import { useEffect, useMemo, useRef, type ReactNode, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, DoubleSide, MeshStandardMaterial, type Group, type Material } from 'three'
import { ACCENTS, PAD_COLORS, SHELL_COLORS, findOption, type Config } from '../config/catalog'
import { useUiStore } from '../store/useUiStore'
import { relativeLuminance } from '../utils/color'
import { stepSpring, useReducedMotion, type Spring } from '../utils/motion'
import { BAND, CUP } from './dimensions'
import { Label } from './Label'
import { spreadLayers, type LayerId, type LayerRefs } from './layers'
import {
  ACCENT_PRESET,
  FINISH_PRESETS,
  PAD_PRESETS,
  PLATE_PRESETS,
  THREAD_PRESET,
  useSurface,
} from './materials'
import { createParts, type Parts } from './parts'
import { markMoved } from './productMotion'
import { useSceneStore } from './sceneStore'
import { SHOTS } from './shots'
import { surfaceTextures } from './textures'

type Side = -1 | 1
const SIDES: readonly Side[] = [1, -1]
const RAD = Math.PI / 180

/** Thread is a touch lighter than dark leather and a touch darker than light leather. */
function threadColor(hex: string): string {
  const dark = relativeLuminance(hex) < 0.3
  return `#${new Color(hex).lerp(new Color(dark ? '#ffffff' : '#3a2c1c'), dark ? 0.22 : 0.3).getHexString()}`
}

function createFixedMaterials() {
  const dark = (color: string, roughness: number, options = {}) =>
    new MeshStandardMaterial({ color, roughness, vertexColors: true, ...options })
  return {
    polymer: dark('#2a2c30', 0.6),
    hole: dark('#050506', 0.9),
    cloth: dark('#3c3f45', 1, { normalMap: surfaceTextures().weave, side: DoubleSide }),
    led: dark('#0b1a10', 0.4, { emissive: '#7dffab', emissiveIntensity: 1.1 }),
    steel: dark('#b9bdc4', 0.32, { metalness: 1 }),
    copper: dark('#c9784a', 0.3, { metalness: 1 }),
    film: dark('#c9a56a', 0.28, { metalness: 0.4 }),
    board: dark('#1c4a4b', 0.36),
    chip: dark('#1b1c1f', 0.48),
    gold: dark('#e0b968', 0.28, { metalness: 1 }),
    battery: dark('#c4c8cd', 0.42, { metalness: 0.85 }),
  } satisfies Record<string, Material>
}
type FixedMaterials = ReturnType<typeof createFixedMaterials>

interface SurfaceSet {
  readonly shell: Material
  readonly plate: Material
  readonly pad: Material
  readonly accent: Material
  readonly thread: Material
}

function Part({
  geometry,
  material,
  shadow = true,
  ...props
}: {
  geometry: Parts['shell']
  material: Material
  shadow?: boolean
  position?: readonly [number, number, number]
}) {
  const { position = [0, 0, 0] } = props
  return (
    <mesh
      geometry={geometry}
      material={material}
      position={[position[0], position[1], position[2]]}
      castShadow={shadow}
      receiveShadow
    />
  )
}

/** Loudspeaker, circuit board and battery. Only drawn while the cup is open. */
function Board({ parts, fixed }: { parts: Parts; fixed: FixedMaterials }) {
  return (
    <group position-z={0.0062}>
      <Part geometry={parts.board} material={fixed.board} />
      <Part geometry={parts.chips} material={fixed.chip} />
      <Part geometry={parts.pads} material={fixed.gold} shadow={false} />
      <Part geometry={parts.battery} material={fixed.battery} />
    </group>
  )
}

function Driver({ parts, fixed }: { parts: Parts; fixed: FixedMaterials }) {
  return (
    <group position-z={-0.0012}>
      <Part geometry={parts.basket} material={fixed.steel} />
      <Part geometry={parts.diaphragm} material={fixed.film} />
      <Part geometry={parts.coil} material={fixed.copper} />
      <Part geometry={parts.magnet} material={fixed.steel} />
    </group>
  )
}

function Cup({
  side,
  parts,
  surfaces,
  fixed,
  layers,
  inside,
  children,
}: {
  side: Side
  parts: Parts
  surfaces: SurfaceSet
  fixed: FixedMaterials
  /** Only the right cup comes apart. */
  layers: LayerRefs | null
  inside: RefObject<Group | null> | null
  children: ReactNode
}) {
  const ref = (id: LayerId) => (layers ? { ref: layers[id] } : {})
  return (
    <>
      <group {...ref('shell')}>
        <Part geometry={parts.shell} material={surfaces.shell} />
        <Part geometry={parts.gap} material={fixed.polymer} shadow={false} />
        <Part geometry={parts.microphone} material={fixed.hole} shadow={false} />
        {side > 0 && (
          <>
            <Part geometry={parts.wheelSlot} material={fixed.hole} shadow={false} />
            <Part geometry={parts.wheel} material={surfaces.accent} position={parts.wheelAt} />
            <Part geometry={parts.buttonGap} material={fixed.hole} shadow={false} />
            <Part geometry={parts.button} material={surfaces.shell} shadow={false} />
            <Part geometry={parts.portRim} material={surfaces.accent} shadow={false} />
            <Part geometry={parts.port} material={fixed.hole} shadow={false} />
            <Part geometry={parts.led} material={fixed.led} shadow={false} />
          </>
        )}
      </group>
      <group {...ref('ring')}>
        <Part geometry={parts.ring} material={surfaces.accent} />
      </group>
      <group {...ref('plate')}>
        <Part geometry={parts.plate} material={surfaces.plate} />
        {children}
      </group>
      <group {...ref('baffle')}>
        <Part geometry={parts.baffle} material={fixed.polymer} />
      </group>
      <group {...ref('cloth')}>
        <Part geometry={parts.cloth} material={fixed.cloth} />
      </group>
      <group {...ref('cushion')}>
        <Part geometry={parts.cushion} material={surfaces.pad} />
        <Part geometry={parts.stitches} material={surfaces.thread} shadow={false} />
      </group>
      {layers && inside && (
        <group ref={inside} visible={false}>
          <group {...ref('board')}>
            <Board parts={parts} fixed={fixed} />
          </group>
          <group {...ref('driver')}>
            <Driver parts={parts} fixed={fixed} />
          </group>
        </group>
      )}
    </>
  )
}

/** The product, built entirely in code. Origin between the cups, resting on FLOOR_Y. */
export function Headphones({ config }: { config: Config }) {
  const reduceMotion = useReducedMotion()
  const register = useSceneStore((state) => state.register)
  const shellHex = findOption(SHELL_COLORS, config.shell).hex
  const padHex = findOption(PAD_COLORS, config.padColor).hex
  const accentHex = findOption(ACCENTS, config.accent).hex

  const parts = useMemo(() => createParts(), [])
  const fixed = useMemo(() => createFixedMaterials(), [])

  const surfaces: SurfaceSet = {
    shell: useSurface(FINISH_PRESETS[config.finish], shellHex, reduceMotion),
    plate: useSurface(PLATE_PRESETS[config.finish], shellHex, reduceMotion),
    pad: useSurface(PAD_PRESETS[config.pad], padHex, reduceMotion),
    accent: useSurface(ACCENT_PRESET, accentHex, reduceMotion),
    thread: useSurface(THREAD_PRESET, threadColor(padHex), reduceMotion),
  }

  const swivelRight = useRef<Group>(null)
  const swivelLeft = useRef<Group>(null)
  const inside = useRef<Group>(null)
  const warmup = useRef(4)
  const plate = useRef<Group>(null)
  const ring = useRef<Group>(null)
  const shell = useRef<Group>(null)
  const board = useRef<Group>(null)
  const driver = useRef<Group>(null)
  const baffle = useRef<Group>(null)
  const cloth = useRef<Group>(null)
  const cushion = useRef<Group>(null)
  const layers = useMemo<LayerRefs>(
    () => ({ plate, ring, shell, board, driver, baffle, cloth, cushion }),
    [],
  )
  const springs = useRef<{ right: Spring; left: Spring; open: Spring }>({
    right: { value: SHOTS.shell.swivel[0] * RAD, velocity: 0 },
    left: { value: SHOTS.shell.swivel[1] * RAD, velocity: 0 },
    open: { value: 0, velocity: 0 },
  })

  useEffect(() => {
    register({ layers })
    markMoved()
    return () => register({ layers: null })
  }, [register, layers])

  useEffect(
    () => () => {
      parts.dispose()
      Object.values(fixed).forEach((material) => material.dispose())
    },
    [parts, fixed],
  )

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05)
    const { section, exploded } = useUiStore.getState()
    const [right, left] = SHOTS[exploded ? 'exploded' : section].swivel
    const s = springs.current
    const smooth = reduceMotion ? 0.001 : 0.42
    stepSpring(s.right, right * RAD, smooth, delta)
    stepSpring(s.left, left * RAD, smooth, delta)
    stepSpring(s.open, exploded ? 1 : 0, reduceMotion ? 0.001 : 0.5, delta)
    if (swivelRight.current) swivelRight.current.rotation.y = s.right.value
    if (swivelLeft.current) swivelLeft.current.rotation.y = s.left.value
    const open = s.open.value
    const speed = Math.abs(s.right.velocity) + Math.abs(s.left.velocity) + Math.abs(s.open.velocity)
    if (speed > 0.0004) markMoved()
    // Drawn during the fade-in as well, so opening the cup later never stalls.
    if (warmup.current > 0) warmup.current--
    if (inside.current) inside.current.visible = open > 0.004 || warmup.current > 0
    spreadLayers(layers, open)
  })

  const engraving = config.engraving.trim()

  return (
    <group>
      <Part geometry={parts.band} material={surfaces.shell} />
      <Part geometry={parts.bandPad} material={surfaces.pad} />
      {SIDES.map((side) => (
        <group key={side} position={[side * BAND.rx, CUP.y, 0]}>
          <Part
            geometry={parts.bandCap}
            material={surfaces.accent}
            position={[side * -0.0002, -CUP.y - 0.0028, 0]}
          />
          <group ref={side > 0 ? swivelRight : swivelLeft}>
            <Part geometry={parts.stem} material={surfaces.accent} />
            <group rotation-y={side * (Math.PI / 2)}>
              <group position-z={-CUP.yokeZ}>
                <group position-z={CUP.yokeZ}>
                  <Part geometry={parts.yoke} material={surfaces.accent} />
                  {SIDES.map((end) => (
                    <group key={end} position-x={end * (CUP.a + 0.0032)}>
                      <Part geometry={parts.pivot} material={surfaces.accent} />
                      <Part
                        geometry={parts.screw}
                        material={fixed.steel}
                        position={[end * 0.0024, 0, 0]}
                      />
                    </group>
                  ))}
                </group>
                <Cup
                  side={side}
                  parts={parts}
                  surfaces={surfaces}
                  fixed={fixed}
                  layers={side > 0 ? layers : null}
                  inside={side > 0 ? inside : null}
                >
                  {side > 0 && engraving.length > 0 ? (
                    <Label
                      text={engraving}
                      hex={shellHex}
                      finish={config.finish}
                      geometry={parts.engravingLabel}
                    />
                  ) : (
                    <Label
                      text="Nimbus"
                      hex={shellHex}
                      finish={config.finish}
                      geometry={parts.brandLabel}
                      weight={600}
                      letterSpacing={2}
                    />
                  )}
                </Cup>
              </group>
            </group>
          </group>
        </group>
      ))}
    </group>
  )
}
