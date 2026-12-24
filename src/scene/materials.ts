import { useEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, MeshPhysicalMaterial, Vector2, Vector3, type Texture } from 'three'
import type { FinishId, PadMaterialId } from '../config/catalog'
import { FLOOR_Y, TOP_Y } from './dimensions'
import { flatNormal, surfaceTextures } from './textures'

export type GrainId = 'blast' | 'leather' | 'velour' | 'turned'

export interface SurfacePreset {
  readonly metalness: number
  readonly roughness: number
  readonly clearcoat?: number
  readonly clearcoatRoughness?: number
  readonly sheen?: number
  readonly sheenRoughness?: number
  /** 0..1, how far the sheen tint is lifted toward white. */
  readonly sheenTint?: number
  readonly envMapIntensity?: number
  readonly normalScale?: number
  /** Stretches reflections across the turning marks of the face plate. */
  readonly anisotropy?: number
  readonly grain?: GrainId
}

export const FINISH_PRESETS: Record<FinishId, SurfacePreset> = {
  matte: {
    metalness: 0,
    roughness: 0.56,
    sheen: 0.2,
    sheenRoughness: 0.5,
    sheenTint: 0.3,
    envMapIntensity: 0.8,
    normalScale: 0.1,
    grain: 'blast',
  },
  anodized: {
    metalness: 1,
    roughness: 0.34,
    envMapIntensity: 1.7,
    normalScale: 0.1,
    grain: 'blast',
  },
  gloss: {
    metalness: 0,
    roughness: 0.32,
    envMapIntensity: 0.9,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    normalScale: 0,
    grain: 'blast',
  },
}

/** The face plate is turned on a lathe, so the metal finish gets circular marks. */
export const PLATE_PRESETS: Record<FinishId, SurfacePreset> = {
  matte: { ...FINISH_PRESETS.matte, normalScale: 0, grain: 'turned' },
  anodized: {
    ...FINISH_PRESETS.anodized,
    roughness: 0.3,
    anisotropy: 0.75,
    normalScale: 0.35,
    grain: 'turned',
  },
  gloss: { ...FINISH_PRESETS.gloss, grain: 'turned' },
}

export const PAD_PRESETS: Record<PadMaterialId, SurfacePreset> = {
  protein: {
    metalness: 0,
    roughness: 0.5,
    envMapIntensity: 0.8,
    sheen: 0.2,
    sheenRoughness: 0.6,
    sheenTint: 0.3,
    normalScale: 0.28,
    grain: 'leather',
  },
  nappa: {
    metalness: 0,
    roughness: 0.42,
    envMapIntensity: 0.8,
    sheen: 0.3,
    sheenRoughness: 0.45,
    sheenTint: 0.35,
    normalScale: 0.85,
    grain: 'leather',
  },
  velour: {
    metalness: 0,
    roughness: 1,
    envMapIntensity: 0.85,
    sheen: 1,
    sheenRoughness: 0.42,
    sheenTint: 0.45,
    normalScale: 0.9,
    grain: 'velour',
  },
}

export const ACCENT_PRESET: SurfacePreset = {
  metalness: 1,
  roughness: 0.17,
  envMapIntensity: 1.25,
}

export const THREAD_PRESET: SurfacePreset = { metalness: 0, roughness: 0.6 }

/**
 * Every surface gets a normal map, smooth ones a flat one. That way all of them
 * share a single shader program instead of compiling one per combination.
 */
const grainOf = (preset: SurfacePreset): Texture =>
  preset.grain ? surfaceTextures()[preset.grain] : flatNormal()

const NUMERIC_KEYS = [
  'metalness',
  'roughness',
  'clearcoat',
  'clearcoatRoughness',
  'sheen',
  'sheenRoughness',
  'envMapIntensity',
  'anisotropy',
] as const
type NumericKey = (typeof NUMERIC_KEYS)[number]

/**
 * Clearcoat, sheen and anisotropy never drop to exactly zero: that would
 * switch the shader program and stutter in the middle of a colour change.
 */
const EPSILON = 0.0001
const DEFAULTS: Record<NumericKey, number> = {
  metalness: 0,
  roughness: 1,
  clearcoat: EPSILON,
  clearcoatRoughness: 0.1,
  sheen: EPSILON,
  sheenRoughness: 1,
  envMapIntensity: 1,
  anisotropy: EPSILON,
}
const WHITE = new Color('#ffffff')

interface SurfaceState {
  color: Color
  sheenColor: Color
  values: Record<NumericKey, number>
  normalScale: number
}

function createState(): SurfaceState {
  return { color: new Color(), sheenColor: new Color(), values: { ...DEFAULTS }, normalScale: 0 }
}

function resolveState(preset: SurfacePreset, hex: string, into: SurfaceState): void {
  into.color.set(hex)
  into.sheenColor.set(hex).lerp(WHITE, preset.sheenTint ?? 0)
  for (const key of NUMERIC_KEYS) into.values[key] = preset[key] ?? DEFAULTS[key]
  into.normalScale = preset.normalScale ?? 0
}

function copyState(from: SurfaceState, to: SurfaceState): void {
  to.color.copy(from.color)
  to.sheenColor.copy(from.sheenColor)
  Object.assign(to.values, from.values)
  to.normalScale = from.normalScale
}

/** Writes a blend of two states into the material; colour is blended in the shader instead. */
function applyState(
  material: MeshPhysicalMaterial,
  from: SurfaceState,
  to: SurfaceState,
  t: number,
): void {
  const mix = (a: number, b: number) => a + (b - a) * t
  material.color.copy(to.color)
  material.metalness = to.values.metalness
  material.roughness = to.values.roughness
  material.clearcoat = to.values.clearcoat
  material.sheenColor.copy(from.sheenColor).lerp(to.sheenColor, t)
  material.sheen = mix(from.values.sheen, to.values.sheen)
  material.sheenRoughness = mix(from.values.sheenRoughness, to.values.sheenRoughness)
  material.clearcoatRoughness = mix(from.values.clearcoatRoughness, to.values.clearcoatRoughness)
  material.envMapIntensity = mix(from.values.envMapIntensity, to.values.envMapIntensity)
  material.anisotropy = mix(from.values.anisotropy, to.values.anisotropy)
  const scale = mix(from.normalScale, to.normalScale)
  material.normalScale.set(scale, scale)
}

interface WaveUniforms {
  uWaveY: { value: number }
  uFromColor: { value: Color }
  /** roughness, metalness, clearcoat of the surface that is being replaced */
  uFromSurface: { value: Vector3 }
}

/**
 * Adds the colour wave: below `uWaveY` a fragment shows the new surface, above
 * it still shows the old one. The new finish climbs the product like dye in
 * paper instead of fading in everywhere at once.
 */
function installWave(material: MeshPhysicalMaterial, uniforms: WaveUniforms): void {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vWaveY;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvWaveY = ( modelMatrix * vec4( transformed, 1.0 ) ).y;',
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying float vWaveY;
uniform float uWaveY;
uniform vec3 uFromColor;
uniform vec3 uFromSurface;`,
      )
      .replace(
        'vec4 diffuseColor = vec4( diffuse, opacity );',
        `float waveOld = smoothstep( uWaveY - 0.012, uWaveY + 0.012, vWaveY );
	vec4 diffuseColor = vec4( mix( diffuse, uFromColor, waveOld ), opacity );`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, uFromSurface.x, waveOld );',
      )
      .replace(
        '#include <metalnessmap_fragment>',
        '#include <metalnessmap_fragment>\nmetalnessFactor = mix( metalnessFactor, uFromSurface.y, waveOld );',
      )
      .replace(
        '#include <lights_physical_fragment>',
        `#include <lights_physical_fragment>
	#ifdef USE_CLEARCOAT
		material.clearcoat = mix( material.clearcoat, uFromSurface.z, waveOld );
	#endif
	#ifdef USE_ANISOTROPY
		// The grain runs in circles; at the centre its axes collapse and would flash.
		material.anisotropyT = normalize( material.anisotropyT - normal * dot( normal, material.anisotropyT ) );
		material.anisotropyB = cross( normal, material.anisotropyT );
	#endif`,
      )
  }
  material.customProgramCacheKey = () => 'nimbus-wave'
}

const WAVE_SECONDS = 0.95
const WAVE_START = FLOOR_Y - 0.015
const WAVE_END = TOP_Y + 0.02
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)

interface Surface {
  material: MeshPhysicalMaterial
  from: SurfaceState
  to: SurfaceState
  uniforms: WaveUniforms
  /** 0..1, 1 = settled */
  progress: number
  pendingMap: Texture | null
}

function createSurface(preset: SurfacePreset, hex: string, normalMap: Texture): Surface {
  const material = new MeshPhysicalMaterial({
    normalMap,
    normalScale: new Vector2(0, 0),
    vertexColors: true,
  })
  const from = createState()
  const to = createState()
  resolveState(preset, hex, to)
  copyState(to, from)
  const uniforms: WaveUniforms = {
    uWaveY: { value: WAVE_END },
    uFromColor: { value: new Color(hex) },
    uFromSurface: { value: new Vector3() },
  }
  installWave(material, uniforms)
  applyState(material, from, to, 1)
  return { material, from, to, uniforms, progress: 1, pendingMap: null }
}

function retarget(
  surface: Surface,
  preset: SurfacePreset,
  hex: string,
  map: Texture,
  instant: boolean,
): void {
  const { from, to, uniforms, material } = surface
  copyState(to, from)
  resolveState(preset, hex, to)
  uniforms.uFromColor.value.copy(from.color)
  uniforms.uFromSurface.value.set(
    from.values.roughness,
    from.values.metalness,
    from.values.clearcoat,
  )
  surface.pendingMap = map === material.normalMap ? null : map
  surface.progress = instant ? 0.999 : 0
}

function advance(surface: Surface, delta: number): void {
  if (surface.progress >= 1) return
  surface.progress = Math.min(1, surface.progress + delta / WAVE_SECONDS)
  const t = easeInOut(surface.progress)
  surface.uniforms.uWaveY.value = WAVE_START + (WAVE_END - WAVE_START) * t
  if (surface.pendingMap && surface.progress > 0.45) {
    // Same slot, same program: only the texture changes, nothing recompiles.
    surface.material.normalMap = surface.pendingMap
    surface.pendingMap = null
  }
  applyState(surface.material, surface.from, surface.to, t)
}

/**
 * A physical material that travels to the given preset as a wave. The material
 * is a mutable GPU resource updated imperatively every frame, which is the
 * normal react-three-fiber pattern; all mutation lives in the plain helper
 * functions above and the hook only stores targets.
 */
export function useSurface(
  preset: SurfacePreset,
  hex: string,
  reduceMotion: boolean,
): MeshPhysicalMaterial {
  const normalMap = grainOf(preset)
  const [surface] = useState(() => createSurface(preset, hex, normalMap))

  useEffect(() => {
    retarget(surface, preset, hex, normalMap, reduceMotion)
  }, [surface, preset, hex, normalMap, reduceMotion])

  useEffect(() => () => surface.material.dispose(), [surface])

  useFrame((_, delta) => advance(surface, Math.min(delta, 0.05)))

  return surface.material
}

/** One reusable material without the wave, for the small samples in the dock. */
export function createSampleMaterial() {
  const material = new MeshPhysicalMaterial({
    normalMap: flatNormal(),
    normalScale: new Vector2(0, 0),
    vertexColors: true,
  })
  const state = createState()
  // Switches on clearcoat, sheen and anisotropy, so the program never changes.
  applyState(material, state, state, 1)
  return {
    material,
    style(preset: SurfacePreset, hex: string): void {
      resolveState(preset, hex, state)
      applyState(material, state, state, 1)
      material.normalMap = grainOf(preset)
    },
  }
}
