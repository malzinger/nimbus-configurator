import { useEffect, useMemo } from 'react'
import { relativeLuminance } from '../utils/color'
import { DIM } from './dimensions'
import { createLabelTexture } from './textures'

interface LabelProps {
  text: string
  /** Colour of the surface the label sits on; decides light vs dark etching. */
  hex: string
  side: -1 | 1
  width?: number
  weight?: number
}

/** Laser-etched text on the outer face of an ear cup. */
export function Label({ text, hex, side, width = 0.05, weight = 600 }: LabelProps) {
  const light = relativeLuminance(hex) < 0.35
  const color = light ? 'rgba(255,255,255,0.62)' : 'rgba(0,0,0,0.55)'
  const texture = useMemo(() => createLabelTexture({ text, color, weight }), [text, color, weight])
  useEffect(() => () => texture.dispose(), [texture])

  return (
    <mesh
      rotation-y={side * (Math.PI / 2)}
      position={[side * (DIM.cupDepth / 2 + 0.0003), 0, 0]}
      renderOrder={2}
    >
      <planeGeometry args={[width, width / 4]} />
      <meshStandardMaterial
        map={texture}
        transparent
        depthWrite={false}
        roughness={0.5}
        polygonOffset
        polygonOffsetFactor={-2}
        polygonOffsetUnits={-2}
      />
    </mesh>
  )
}
