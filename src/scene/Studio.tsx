import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3 } from 'three'
import { STUDIO_SETS, type StudioSet } from '../config/sets'
import { useUiStore } from '../store/useUiStore'
import { stepSpring, useReducedMotion, type Spring } from '../utils/motion'
import { FloorShadow } from './FloorShadow'
import { SHOTS } from './shots'
import { StudioLight } from './studioLight'

const RAD = Math.PI / 180
const KEY_LIGHT = new Vector3(-0.32, 0.62, 0.36)
/** The light changes when the colour wave is halfway up the product. */
const WAVE_MIDDLE = 420

function StudioEnvironment({ studioSet }: { studioSet: StudioSet }) {
  const getThree = useThree((state) => state.get)
  const gl = useThree((state) => state.gl)
  const light = useMemo(() => new StudioLight(gl), [gl])
  const ready = useUiStore((state) => state.stageReady)

  useEffect(() => {
    const { scene } = getThree()
    const apply = () => {
      scene.environment = light.environment(studioSet)
    }
    if (!scene.environment) {
      apply()
      return
    }
    const timer = window.setTimeout(apply, WAVE_MIDDLE)
    return () => window.clearTimeout(timer)
  }, [getThree, light, studioSet])

  // Bake the other sets one by one while the page is idle.
  useEffect(() => {
    if (!ready) return
    const timer = window.setInterval(() => {
      const next = Object.values(STUDIO_SETS).find((set) => !light.has(set))
      if (next) light.environment(next)
      else window.clearInterval(timer)
    }, 700)
    return () => window.clearInterval(timer)
  }, [light, ready])

  useEffect(() => {
    const { scene } = getThree()
    return () => {
      scene.environment = null
      light.dispose()
    }
  }, [getThree, light])
  return null
}

/** The softboxes travel with the camera from shot to shot, as in a real studio. */
function LightRig() {
  const yaw = useRef<Spring>({ value: SHOTS.shell.azimuth * RAD, velocity: 0 })
  const reduceMotion = useReducedMotion()
  useFrame(({ scene }, delta) => {
    const { section, exploded } = useUiStore.getState()
    const target = SHOTS[exploded ? 'exploded' : section].azimuth * RAD
    stepSpring(yaw.current, target, reduceMotion ? 0.001 : 0.7, Math.min(delta, 0.05))
    scene.environmentRotation.y = yaw.current.value
  })
  return null
}

/** Studio light: softboxes baked into an environment map plus one key light for real shadows. */
export function Studio({ studioSet, shadows }: { studioSet: StudioSet; shadows: boolean }) {
  return (
    <>
      <StudioEnvironment studioSet={studioSet} />
      <LightRig />
      <directionalLight
        castShadow
        position={KEY_LIGHT}
        intensity={1.7}
        color="#fffaf3"
        shadow-mapSize={[2048, 2048]}
        shadow-radius={5}
        shadow-bias={-0.0006}
        shadow-normalBias={0.0009}
        shadow-camera-left={-0.19}
        shadow-camera-right={0.19}
        shadow-camera-top={0.17}
        shadow-camera-bottom={-0.17}
        shadow-camera-near={0.3}
        shadow-camera-far={1.4}
      />
      {shadows && <FloorShadow light={KEY_LIGHT} color={studioSet.ink} />}
    </>
  )
}
