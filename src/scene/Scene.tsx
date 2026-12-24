import { Suspense, useEffect, useRef, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { CustomToneMapping, PCFShadowMap, type Group } from 'three'
import type { Config } from '../config/catalog'
import { STUDIO_SETS } from '../config/sets'
import { useConfigStore } from '../store/useConfigStore'
import { useUiStore } from '../store/useUiStore'
import { ARBridge } from './ar/ARBridge'
import { useArStore } from './ar/arStore'
import { CameraRig } from './CameraRig'
import { Captions } from './Captions'
import { Headphones } from './Headphones'
import { SampleStudio } from './SampleStudio'
import { useSceneStore } from './sceneStore'
import { Studio } from './Studio'
import { Warmup } from './Warmup'
import { installToneMapping } from './toneMapping'

installToneMapping()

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

/** False while the stage is scrolled out of view, e.g. inside an embedding page. */
function useOnScreen(): [React.RefObject<HTMLDivElement | null>, boolean] {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(true)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry?.isIntersecting ?? true),
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return [ref, visible]
}

export function Scene() {
  const config = useConfigStore((state) => state.config)
  const inAr = useArStore((state) => state.session !== null)
  const [ref, visible] = useOnScreen()
  const ready = useUiStore((state) => state.stageReady)

  return (
    <div ref={ref} className="stage__canvas" data-ready={ready || undefined}>
      <Canvas
        dpr={[1, 2]}
        frameloop={ready && (visible || inAr) ? 'always' : 'never'}
        shadows={{ type: PCFShadowMap }}
        camera={{ fov: 24, near: 0.02, far: 20, position: [0.34, 0.12, 0.44] }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          toneMapping: CustomToneMapping,
          toneMappingExposure: 0.88,
        }}
      >
        <Suspense fallback={null}>
          <Studio studioSet={STUDIO_SETS[config.shell]} shadows={!inAr} />
          <ProductRoot config={config} />
          <CameraRig />
          <SampleStudio />
          <Captions />
          <SceneBridge />
          <ARBridge />
          <Warmup />
        </Suspense>
      </Canvas>
    </div>
  )
}
