import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import { useUiStore } from '../store/useUiStore'

/**
 * Compiles all shaders in the background before the first frame is drawn, so
 * the page stays responsive and the product appears complete.
 */
export function Warmup() {
  const getThree = useThree((state) => state.get)
  const setStageReady = useUiStore((state) => state.setStageReady)
  useEffect(() => {
    let cancelled = false
    const { gl, scene, camera } = getThree()
    const done = () => {
      if (!cancelled) setStageReady()
    }
    gl.compileAsync(scene, camera).then(done, done)
    return () => {
      cancelled = true
    }
  }, [getThree, setStageReady])
  return null
}
