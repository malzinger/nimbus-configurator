import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useConfigStore } from '../store/useConfigStore'
import { useUiStore } from '../store/useUiStore'
import { SamplePhotographer, requiredSamples } from './samples'

/** Fills the dock with rendered material samples, a few per frame. */
export function SampleStudio() {
  const getThree = useThree((state) => state.get)
  const ready = useUiStore((state) => state.stageReady)
  const photographer = useMemo(() => new SamplePhotographer(), [])
  const prepared = useRef(false)
  useEffect(() => () => photographer.dispose(), [photographer])

  useEffect(() => {
    const { gl, scene } = getThree()
    if (!ready || !scene.environment) return
    const done = () => {
      prepared.current = true
    }
    photographer.prepare(gl, scene.environment).then(done, done)
  }, [getThree, ready, photographer])

  useFrame(({ gl, scene }) => {
    const { environment } = scene
    if (!prepared.current || !environment || gl.xr.isPresenting) return
    const { samples, section, addSamples } = useUiStore.getState()
    const missing = requiredSamples(useConfigStore.getState().config, section)
      .filter((request) => !(request.key in samples))
      .slice(0, 2)
    if (missing.length === 0) return
    addSamples(
      Object.fromEntries(
        missing.map((request) => [request.key, photographer.shoot(gl, environment, request)]),
      ),
    )
  })
  return null
}
