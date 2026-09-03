import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { RingGeometry, Vector3, type Mesh } from 'three'
import { FLOOR_Y } from '../dimensions'
import { useSceneStore } from '../sceneStore'
import { useArStore } from './arStore'

export const AR_OVERLAY_ID = 'ar-overlay'
const hitPosition = new Vector3()
const viewerPosition = new Vector3()

/**
 * Runs WebXR "immersive-ar" sessions on Android Chrome: requests the session
 * when the store asks for it, tracks a hit-test reticle on real surfaces and
 * keeps the product on it until the user taps to place. R3F swaps its render
 * loop to the XR animation loop automatically once the session is set.
 */
export function ARBridge() {
  const getThree = useThree((state) => state.get)
  const requested = useArStore((state) => state.requested)
  const session = useArStore((state) => state.session)
  const reticle = useRef<Mesh>(null)
  const hitSource = useRef<XRHitTestSource | null>(null)
  const ringGeometry = useMemo(() => new RingGeometry(0.045, 0.055, 48).rotateX(-Math.PI / 2), [])

  useEffect(() => {
    if (!requested || session) return
    const xr = navigator.xr
    if (!xr) {
      useArStore.getState().setError('WebXR is not available in this browser.')
      return
    }
    let cancelled = false
    ;(async () => {
      try {
        const overlay = document.getElementById(AR_OVERLAY_ID)
        const xrSession = await xr.requestSession('immersive-ar', {
          requiredFeatures: ['hit-test'],
          optionalFeatures: overlay ? ['dom-overlay'] : [],
          ...(overlay ? { domOverlay: { root: overlay } } : {}),
        })
        if (cancelled) {
          await xrSession.end()
          return
        }
        const { gl } = getThree()
        gl.xr.enabled = true
        gl.xr.setReferenceSpaceType('local')
        await gl.xr.setSession(xrSession)
        const viewer = await xrSession.requestReferenceSpace('viewer')
        hitSource.current = xrSession.requestHitTestSource
          ? ((await xrSession.requestHitTestSource({ space: viewer })) ?? null)
          : null
        xrSession.addEventListener('select', () => {
          if (reticle.current?.visible) useArStore.getState().setPlaced(true)
        })
        xrSession.addEventListener(
          'end',
          () => {
            hitSource.current?.cancel()
            hitSource.current = null
            const product = useSceneStore.getState().product
            if (product) {
              product.position.set(0, 0, 0)
              product.rotation.set(0, 0, 0)
            }
            useArStore.getState().setSession(null)
          },
          { once: true },
        )
        useArStore.getState().setSession(xrSession)
      } catch (error) {
        useArStore.getState().setError(error instanceof Error ? error.message : String(error))
      }
    })()
    return () => {
      cancelled = true
    }
  }, [requested, session, getThree])

  useFrame(({ camera, gl }, _delta, frame) => {
    const ring = reticle.current
    if (!ring) return
    const source = hitSource.current
    const referenceSpace = gl.xr.getReferenceSpace()
    if (!frame || !source || !referenceSpace) {
      ring.visible = false
      return
    }
    const pose = frame.getHitTestResults(source)[0]?.getPose(referenceSpace)
    if (!pose) {
      ring.visible = false
      return
    }
    const placed = useArStore.getState().placed
    ring.visible = !placed
    ring.matrix.fromArray(pose.transform.matrix)

    const product = useSceneStore.getState().product
    if (product && !placed) {
      hitPosition.setFromMatrixPosition(ring.matrix)
      product.position.set(hitPosition.x, hitPosition.y - FLOOR_Y, hitPosition.z)
      camera.getWorldPosition(viewerPosition)
      product.rotation.set(
        0,
        Math.atan2(viewerPosition.x - hitPosition.x, viewerPosition.z - hitPosition.z),
        0,
      )
    }
  })

  return (
    <mesh ref={reticle} geometry={ringGeometry} matrixAutoUpdate={false} visible={false}>
      <meshBasicMaterial color="#ffffff" transparent opacity={0.85} />
    </mesh>
  )
}
