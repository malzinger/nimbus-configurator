import { useEffect, useRef } from 'react'
import { CameraControls, CameraControlsImpl } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Vector3, type PerspectiveCamera } from 'three'
import { useUiStore } from '../store/useUiStore'
import { useReducedMotion } from '../utils/motion'
import { useArStore } from './ar/arStore'
import { SHOTS, composeShot, shotDistance, type Shot, type ShotId } from './shots'

const RAD = Math.PI / 180
const IDLE_DELAY = 3.2
/** Slow sway of the camera while nobody touches it. */
const SWAY = { amplitude: 0.13, speed: 0.34 }
const EMBEDDED = window.self !== window.top

function shotPosition(shot: Shot, distance: number, into: Vector3): Vector3 {
  const azimuth = shot.azimuth * RAD
  const elevation = shot.elevation * RAD
  return into.set(
    shot.target[0] + Math.sin(azimuth) * Math.cos(elevation) * distance,
    shot.target[1] + Math.sin(elevation) * distance,
    shot.target[2] + Math.cos(azimuth) * Math.cos(elevation) * distance,
  )
}

/** Moves the optical centre into the free area between header and dock. */
function applyInsets(
  camera: PerspectiveCamera,
  width: number,
  height: number,
  top: number,
  bottom: number,
): void {
  camera.setViewOffset(width, height, 0, (bottom - top) / 2, width, height)
}

/**
 * Camera that visits the part being configured. Every option group has its own
 * shot; the person can still orbit freely, and the camera only takes over again
 * when another group is opened.
 */
export function CameraRig() {
  const controls = useRef<CameraControlsImpl>(null)
  const getThree = useThree((state) => state.get)
  const width = useThree((state) => state.size.width)
  const height = useThree((state) => state.size.height)
  const top = useUiStore((state) => state.insets.top)
  const bottom = useUiStore((state) => state.insets.bottom)
  const section = useUiStore((state) => state.section)
  const exploded = useUiStore((state) => state.exploded)
  const ready = useUiStore((state) => state.stageReady)
  const inAr = useArStore((state) => state.session !== null)
  const reduceMotion = useReducedMotion()
  const started = useRef(false)
  const activeShot = useRef<ShotId | null>(null)
  const idle = useRef(0)
  const sway = useRef(0)

  useEffect(() => {
    const rig = controls.current
    if (!rig || inAr) return
    const camera = getThree().camera as PerspectiveCamera
    applyInsets(camera, width, height, top, bottom)
    const id = exploded ? 'exploded' : section
    const shot = composeShot(id, width, height)
    const distance = shotDistance(shot, camera.fov, width, height, height - top - bottom)
    rig.minDistance = 0.16
    rig.maxDistance = distance * 1.7

    if (activeShot.current === id && started.current) {
      // Same view, new window size: keep the direction, refit the distance.
      void rig.dollyTo(distance, false)
      return
    }
    activeShot.current = id
    const [x, y, z] = shot.target
    const position = new Vector3()
    if (!started.current && ready && bottom > 0) {
      started.current = true
      if (!reduceMotion) {
        // Opening move: start close on the right cup, then pull back.
        const close = shotPosition({ ...SHOTS.accent, azimuth: 74 }, distance * 0.42, position)
        const [cx, cy, cz] = SHOTS.accent.target
        void rig.setLookAt(close.x, close.y, close.z, cx, cy, cz, false)
        rig.smoothTime = 0.85
        window.setTimeout(() => {
          if (controls.current) controls.current.smoothTime = 0.38
        }, 2600)
      }
    }
    shotPosition(shot, distance, position)
    void rig.setLookAt(
      position.x,
      position.y,
      position.z,
      x,
      y,
      z,
      started.current && !reduceMotion,
    )
    idle.current = 0
    sway.current = 0
  }, [getThree, width, height, top, bottom, section, exploded, reduceMotion, inAr, ready])

  useEffect(() => {
    const rig = controls.current
    if (!rig || inAr) return
    const { ACTION } = CameraControlsImpl
    rig.mouseButtons.right = ACTION.NONE
    rig.mouseButtons.middle = ACTION.NONE
    rig.touches.two = ACTION.TOUCH_DOLLY
    rig.touches.three = ACTION.NONE
    // Inside another page the wheel keeps scrolling that page; Ctrl + wheel zooms.
    rig.mouseButtons.wheel = EMBEDDED ? ACTION.NONE : ACTION.DOLLY
    const element = getThree().gl.domElement
    if (EMBEDDED) element.style.touchAction = 'pan-y'
    const onKey = (event: KeyboardEvent) => {
      if (EMBEDDED && event.key === 'Control') {
        rig.mouseButtons.wheel = event.type === 'keydown' ? ACTION.DOLLY : ACTION.NONE
      }
    }
    const rest = () => {
      idle.current = 0
      sway.current = 0
    }
    rig.addEventListener('control', rest)
    window.addEventListener('keydown', onKey)
    window.addEventListener('keyup', onKey)
    return () => {
      rig.removeEventListener('control', rest)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keyup', onKey)
    }
  }, [getThree, inAr])

  useFrame((_, rawDelta) => {
    const rig = controls.current
    if (!rig || reduceMotion) return
    const delta = Math.min(rawDelta, 0.05)
    idle.current += delta
    if (idle.current < IDLE_DELAY) return
    const before = Math.sin(sway.current * SWAY.speed)
    sway.current += delta
    const after = Math.sin(sway.current * SWAY.speed)
    void rig.rotate((after - before) * SWAY.amplitude, 0, false)
  })

  if (inAr) return null
  return (
    <CameraControls
      ref={controls}
      makeDefault
      smoothTime={0.38}
      draggingSmoothTime={0.09}
      minPolarAngle={0.35}
      maxPolarAngle={Math.PI / 2 - 0.02}
    />
  )
}
