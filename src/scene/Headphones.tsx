import { useEffect, useMemo } from 'react'
import {
  CircleGeometry,
  CylinderGeometry,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from 'three'
import { ACCENTS, PAD_COLORS, SHELL_COLORS, findOption, type Config } from '../config/catalog'
import { DIM } from './dimensions'
import { createPuckGeometry } from './geometry'
import { Label } from './Label'
import { ACCENT_PRESET, FINISH_PRESETS, PAD_PRESETS, useSurfaceMaterial } from './materials'
import { createGrainTexture } from './textures'

const SIDES = [-1, 1] as const
const PAD_START = (Math.PI - DIM.padBandArc) / 2
const YOKE_LENGTH = -DIM.cupY - DIM.cupRadius + 0.01
const YOKE_Y = (DIM.cupRadius + DIM.hingeRadius - DIM.cupY) / 2

/** The product, assembled from primitives. Origin at the centre, resting on FLOOR_Y. */
export function Headphones({ config }: { config: Config }) {
  const shellHex = findOption(SHELL_COLORS, config.shell).hex
  const padHex = findOption(PAD_COLORS, config.padColor).hex
  const accentHex = findOption(ACCENTS, config.accent).hex

  const grain = useMemo(() => createGrainTexture(256, 6), [])
  const shell = useSurfaceMaterial(FINISH_PRESETS[config.finish], shellHex)
  const pad = useSurfaceMaterial(PAD_PRESETS[config.pad], padHex, grain)
  const accent = useSurfaceMaterial(ACCENT_PRESET, accentHex)
  const driverMesh = useMemo(
    () => new MeshStandardMaterial({ color: '#0d0d10', roughness: 0.95 }),
    [],
  )

  const geo = useMemo(
    () => ({
      band: new TorusGeometry(DIM.bandRadius, DIM.bandTube, 20, 140, Math.PI),
      bandCap: new SphereGeometry(DIM.bandTube, 20, 12),
      padBand: new TorusGeometry(DIM.padBandRadius, DIM.padBandTube, 16, 90, DIM.padBandArc),
      padBandCap: new SphereGeometry(DIM.padBandTube, 16, 10),
      cup: createPuckGeometry(DIM.cupRadius, DIM.cupDepth, DIM.cupBevel, 96, 8),
      cushion: new TorusGeometry(DIM.cushionMajor, DIM.cushionMinor, 24, 96),
      driver: new CircleGeometry(DIM.cushionMajor - DIM.cushionMinor * 0.25, 64),
      ring: new TorusGeometry(DIM.ringRadius, DIM.ringTube, 12, 96),
      hinge: new CylinderGeometry(DIM.hingeRadius, DIM.hingeRadius, DIM.hingeLength, 32),
      yoke: new CylinderGeometry(DIM.yokeRadius, DIM.yokeRadius, YOKE_LENGTH, 24),
    }),
    [],
  )

  useEffect(
    () => () => {
      Object.values(geo).forEach((geometry) => geometry.dispose())
      grain.dispose()
      driverMesh.dispose()
    },
    [geo, grain, driverMesh],
  )

  const engraving = config.engraving.trim()

  return (
    <group>
      {/* headband with rounded ends */}
      <mesh geometry={geo.band} material={shell} scale={[1, 1, DIM.bandWidth]} />
      {SIDES.map((s) => (
        <mesh
          key={`cap${s}`}
          geometry={geo.bandCap}
          material={shell}
          position={[s * DIM.bandRadius, 0, 0]}
          scale={[1, 1, DIM.bandWidth]}
        />
      ))}
      {/* headband padding, centred on top */}
      <mesh
        geometry={geo.padBand}
        material={pad}
        rotation-z={PAD_START}
        scale={[1, 1, DIM.padBandWidth]}
      />
      {SIDES.map((s) => {
        const angle = s > 0 ? PAD_START : PAD_START + DIM.padBandArc
        return (
          <mesh
            key={`padcap${s}`}
            geometry={geo.padBandCap}
            material={pad}
            position={[Math.cos(angle) * DIM.padBandRadius, Math.sin(angle) * DIM.padBandRadius, 0]}
            scale={[1, 1, DIM.padBandWidth]}
          />
        )
      })}
      {/* ear cups */}
      {SIDES.map((s) => (
        <group key={`cup${s}`} position={[s * DIM.cupX, DIM.cupY, 0]}>
          <mesh geometry={geo.cup} material={shell} rotation-z={Math.PI / 2} />
          <mesh
            geometry={geo.ring}
            material={accent}
            rotation-y={Math.PI / 2}
            position-x={s * (DIM.cupDepth / 2 + 0.0004)}
          />
          <mesh
            geometry={geo.hinge}
            material={accent}
            rotation-z={Math.PI / 2}
            position-y={DIM.cupRadius + DIM.hingeRadius - 0.001}
          />
          <mesh
            geometry={geo.yoke}
            material={shell}
            position={[s * (DIM.bandRadius - DIM.cupX), YOKE_Y, 0]}
          />
          <mesh
            geometry={geo.cushion}
            material={pad}
            rotation-y={Math.PI / 2}
            position-x={-s * (DIM.cupDepth / 2 + DIM.cushionMinor * 0.85)}
            scale={[1, 1, 0.85]}
          />
          <mesh
            geometry={geo.driver}
            material={driverMesh}
            rotation-y={-s * (Math.PI / 2)}
            position-x={-s * (DIM.cupDepth / 2 + 0.003)}
          />
          {s > 0 && engraving.length > 0 ? (
            <Label text={engraving} hex={shellHex} side={s} width={0.05} />
          ) : (
            <Label text="NIMBUS" hex={shellHex} side={s} weight={700} width={0.028} />
          )}
        </group>
      ))}
    </group>
  )
}
