import { useEffect, useMemo } from 'react'
import type { BufferGeometry } from 'three'
import type { FinishId } from '../config/catalog'
import { relativeLuminance } from '../utils/color'
import { createLabelTexture } from './textures'

interface LabelProps {
  text: string
  /** Colour of the surface the label sits on; decides light vs dark etching. */
  hex: string
  finish: FinishId
  geometry: BufferGeometry
  weight?: number
  letterSpacing?: number
}

/** Laser-etched text that follows the dish of the face plate. */
export function Label({
  text,
  hex,
  finish,
  geometry,
  weight = 600,
  letterSpacing = 6,
}: LabelProps) {
  const light = relativeLuminance(hex) < 0.35
  const metal = finish === 'anodized'
  const color = light
    ? metal
      ? 'rgba(236,240,246,0.95)'
      : 'rgba(255,255,255,0.78)'
    : 'rgba(20,18,16,0.66)'
  const texture = useMemo(
    () => createLabelTexture({ text, color, weight, letterSpacing }),
    [text, color, weight, letterSpacing],
  )
  useEffect(() => () => texture.dispose(), [texture])

  return (
    <mesh geometry={geometry} renderOrder={2} receiveShadow>
      <meshStandardMaterial
        map={texture}
        transparent
        depthWrite={false}
        // Lasering burns the dye out of anodised aluminium and leaves bare metal.
        metalness={metal && light ? 0.65 : 0}
        roughness={0.5}
        polygonOffset
        polygonOffsetFactor={-2}
        polygonOffsetUnits={-2}
      />
    </mesh>
  )
}
