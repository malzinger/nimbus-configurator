import { Suspense, useEffect, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import type { Group } from 'three'
import type { Config } from '../config/catalog'
import { useConfigStore } from '../store/useConfigStore'
import { ARBridge } from './ar/ARBridge'
import { useArStore } from './ar/arStore'
import { CameraRig } from './CameraRig'
import { Headphones } from './Headphones'
import { useSceneStore } from './sceneStore'
import { Studio } from './Studio'

/** Exposes renderer, scene and camera to UI code outside the Canvas. */
function SceneBridge() {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)
  const camera = useThree((state) => state.camera)
  const register = useSceneStore((state) => state.register)
  useEffect(() => {
    register({ gl, scene, camera })
    return () => register({ gl: null, scene: null, camera: null })
  }, [gl, scene, camera, register])
  return null
}

function ProductRoot({ config }: { config: Config }) {
  const ref = useRef<Group>(null)
  const register = useSceneStore((state) => state.register)
  useEffect(() => {
    register({ product: ref.current })
    return () => register({ product: null })
  }, [register])
  return (
    <group ref={ref}>
      <Headphones config={config} />
    </group>
  )
}

export function Scene() {
  const config = useConfigStore((state) => state.config)
  const inAr = useArStore((state) => state.session !== null)

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ fov: 30, near: 0.01, far: 20, position: [0.34, 0.12, 0.44] }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMappingExposure = 1.05
      }}
    >
      <Suspense fallback={null}>
        <Studio shadows={!inAr} />
        <ProductRoot config={config} />
        <CameraRig />
        <SceneBridge />
        <ARBridge />
      </Suspense>
    </Canvas>
  )
}
