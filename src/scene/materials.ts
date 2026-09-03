import { useEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, MeshPhysicalMaterial, type Texture } from 'three'
import type { FinishId, PadMaterialId } from '../config/catalog'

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
  readonly bumpScale?: number
}

export const FINISH_PRESETS: Record<FinishId, SurfacePreset> = {
  matte: { metalness: 0.05, roughness: 0.62, envMapIntensity: 1 },
  anodized: { metalness: 1, roughness: 0.34, envMapIntensity: 1.15 },
  gloss: {
    metalness: 0,
    roughness: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.1,
  },
}

export const PAD_PRESETS: Record<PadMaterialId, SurfacePreset> = {
  protein: {
    metalness: 0,
    roughness: 0.6,
    sheen: 0.15,
    sheenRoughness: 0.8,
    sheenTint: 0.3,
    bumpScale: 0.0005,
  },
  nappa: {
    metalness: 0,
    roughness: 0.46,
    sheen: 0.35,
    sheenRoughness: 0.6,
    sheenTint: 0.4,
    clearcoat: 0.12,
    clearcoatRoughness: 0.5,
    bumpScale: 0.00035,
  },
  velour: {
    metalness: 0,
    roughness: 1,
    sheen: 1,
    sheenRoughness: 0.55,
    sheenTint: 0.55,
    bumpScale: 0.0009,
  },
}

export const ACCENT_PRESET: SurfacePreset = { metalness: 1, roughness: 0.14, envMapIntensity: 1.3 }

const NUMERIC_KEYS = [
  'metalness',
  'roughness',
  'clearcoat',
  'clearcoatRoughness',
  'sheen',
  'sheenRoughness',
  'envMapIntensity',
] as const
type NumericKey = (typeof NUMERIC_KEYS)[number]

const DEFAULTS: Record<NumericKey, number> = {
  metalness: 0,
  roughness: 1,
  clearcoat: 0,
  clearcoatRoughness: 0,
  sheen: 0,
  sheenRoughness: 1,
  envMapIntensity: 1,
}
const WHITE = new Color('#ffffff')

interface Targets {
  color: Color
  sheenColor: Color
  values: Record<NumericKey, number>
  bumpScale: number
}

function resolveTargets(
  preset: SurfacePreset,
  hex: string,
  hasBump: boolean,
  into: Targets,
): Targets {
  into.color.set(hex)
  into.sheenColor.set(hex).lerp(WHITE, preset.sheenTint ?? 0)
  for (const key of NUMERIC_KEYS) into.values[key] = preset[key] ?? DEFAULTS[key]
  into.bumpScale = hasBump ? (preset.bumpScale ?? 0) : 0
  return into
}

function applyTargets(material: MeshPhysicalMaterial, targets: Targets): void {
  material.color.copy(targets.color)
  material.sheenColor.copy(targets.sheenColor)
  for (const key of NUMERIC_KEYS) material[key] = targets.values[key]
  material.bumpScale = targets.bumpScale
}

/** Moves every animated parameter a step toward its target (exponential ease). */
function stepTowards(material: MeshPhysicalMaterial, targets: Targets, k: number): void {
  material.color.lerp(targets.color, k)
  material.sheenColor.lerp(targets.sheenColor, k)
  for (const key of NUMERIC_KEYS) material[key] += (targets.values[key] - material[key]) * k
  material.bumpScale += (targets.bumpScale - material.bumpScale) * k
}

/** Swapping a texture slot changes the shader program, so the material must recompile. */
function syncBumpMap(material: MeshPhysicalMaterial, bumpMap: Texture | null): void {
  if (material.bumpMap === bumpMap) return
  material.bumpMap = bumpMap
  material.needsUpdate = true
}

/**
 * A MeshPhysicalMaterial whose colour and surface parameters ease toward the
 * given preset instead of snapping, so option changes read as a material morph.
 *
 * The material is a mutable GPU resource updated imperatively every frame,
 * which is the normal react-three-fiber pattern. All mutation lives in the
 * plain helper functions above; the hook itself only stores targets.
 */
export function useSurfaceMaterial(
  preset: SurfacePreset,
  hex: string,
  bumpMap: Texture | null = null,
): MeshPhysicalMaterial {
  const [{ material, targets }] = useState(() => {
    const initialTargets: Targets = {
      color: new Color(),
      sheenColor: new Color(),
      values: { ...DEFAULTS },
      bumpScale: 0,
    }
    const created = new MeshPhysicalMaterial({ bumpMap })
    applyTargets(created, resolveTargets(preset, hex, bumpMap !== null, initialTargets))
    return { material: created, targets: initialTargets }
  })

  useEffect(() => {
    resolveTargets(preset, hex, bumpMap !== null, targets)
    syncBumpMap(material, bumpMap)
  }, [preset, hex, bumpMap, material, targets])

  useEffect(() => () => material.dispose(), [material])

  useFrame((_, delta) => {
    stepTowards(material, targets, 1 - Math.exp(-delta * 7))
  })

  return material
}
