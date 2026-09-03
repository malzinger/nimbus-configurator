import { useEffect, useMemo, useRef, useState } from 'react'
import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { useArStore } from './ar/arStore'
import { PRODUCT_CENTER_Y } from './dimensions'

const TARGET = new Vector3(0, PRODUCT_CENTER_Y, 0)
const HOME = new Vector3(0.34, 0.12, 0.44)
const INTRO_START = HOME.clone()
  .multiplyScalar(2.2)
  .add(new Vector3(0.25, 0.12, 0))
const INTRO_DURATION = 1.6
const IDLE_DELAY_MS = 4000

const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)
const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Wide stages frame the product at distance 1; narrow (portrait) stages pull the camera back. */
const fitForAspect = (aspect: number) => Math.min(2, Math.max(1, 1.15 / aspect))

/**
 * Orbit camera with a short dolly-in on load and a slow auto-rotate that
 * pauses while the user interacts and resumes after a few idle seconds.
 * Respects prefers-reduced-motion and refits the distance on resize.
 */
export function CameraRig() {
  const getThree = useThree((state) => state.get)
  const aspect = useThree((state) => state.viewport.aspect)
  const inAr = useArStore((state) => state.session !== null)
  const [reduceMotion] = useState(prefersReducedMotion)
  const [autoRotate, setAutoRotate] = useState(!reduceMotion)
  const elapsed = useRef(0)
  const idleTimer = useRef<number | null>(null)

  const fit = fitForAspect(aspect)
  const home = useMemo(() => HOME.clone().multiplyScalar(fit), [fit])
  const introStart = useMemo(() => INTRO_START.clone().multiplyScalar(fit), [fit])

  useEffect(() => {
    const { camera } = getThree()
    if (elapsed.current >= INTRO_DURATION || reduceMotion) {
      // Resize after the intro: keep the user's orbit direction, refit the distance.
      const direction = camera.position.clone().sub(TARGET).normalize()
      camera.position.copy(TARGET).addScaledVector(direction, home.distanceTo(TARGET))
    } else {
      camera.position.copy(introStart)
    }
    camera.lookAt(TARGET)
  }, [getThree, reduceMotion, home, introStart])

  useFrame(({ camera }, delta) => {
    if (reduceMotion || elapsed.current >= INTRO_DURATION) return
    elapsed.current = Math.min(INTRO_DURATION, elapsed.current + delta)
    camera.position.lerpVectors(introStart, home, easeOutCubic(elapsed.current / INTRO_DURATION))
    camera.lookAt(TARGET)
  })

  const onStart = () => {
    setAutoRotate(false)
    if (idleTimer.current !== null) window.clearTimeout(idleTimer.current)
  }
  const onEnd = () => {
    if (reduceMotion) return
    idleTimer.current = window.setTimeout(() => setAutoRotate(true), IDLE_DELAY_MS)
  }
  useEffect(
    () => () => {
      if (idleTimer.current !== null) window.clearTimeout(idleTimer.current)
    },
    [],
  )

  if (inAr) return null
  return (
    <OrbitControls
      makeDefault
      target={TARGET}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={0.3}
      maxDistance={0.9 * fit}
      minPolarAngle={0.4}
      maxPolarAngle={1.45}
      autoRotate={autoRotate}
      autoRotateSpeed={0.6}
      onStart={onStart}
      onEnd={onEnd}
    />
  )
}
