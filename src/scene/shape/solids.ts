import type { BufferGeometry } from 'three'
import { createGrid, type Vec3 } from './grid'
import { createOutline, type Outline } from './outline'
import { arcLengths, filletPath, type ProfilePoint } from './profile'

const TAU = Math.PI * 2

/** Rounds a repeat count so a tiling texture meets itself at the seam. */
const repeats = (length: number, tile: number) => Math.max(1, Math.round(length / tile))

/** Superellipse in one step: position on a rounded cross-section. */
export function sectionPoint(angle: number, half1: number, half2: number, n: number) {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  const e = 2 / n
  return [half1 * Math.sign(c) * Math.abs(c) ** e, half2 * Math.sign(s) * Math.abs(s) ** e] as const
}

/**
 * Extrudes a cross-section around an outline. The section runs up the outside
 * and inward across the top; points follow the outline's true offset curve, so
 * chamfers keep a constant width on the oval.
 */
export function createLoft(
  outline: Outline,
  profile: readonly ProfilePoint[],
  {
    closed = false,
    tile = 0.012,
    shade,
  }: { closed?: boolean; tile?: number; shade?: (j: number, point: ProfilePoint) => number } = {},
): BufferGeometry {
  const lengths = arcLengths(profile)
  const ku = repeats(outline.length, tile)
  return createGrid(
    outline.count,
    profile.length,
    (i, j) => {
      const [o, z] = profile[j]!
      return [outline.x[i]! + outline.nx[i]! * o, outline.y[i]! + outline.ny[i]! * o, z]
    },
    {
      closeU: true,
      closeV: closed,
      uv: (i, j) => [(i / (outline.count - 1)) * ku, lengths[j]! / tile],
      ...(shade ? { shade: (_i: number, j: number) => shade(j, profile[j]!) } : {}),
    },
  )
}

/**
 * Fills an outline with a height field. `height` receives the normalised
 * radius (1 at the rim, 0 in the centre). Polar texture coordinates make a
 * streak texture run in circles, like a surface turned on a lathe.
 */
export function createDisc(
  outline: Outline,
  offset: number,
  radii: readonly number[],
  height: (s: number) => number,
  {
    flip = false,
    uv = 'polar',
    tile = 0.012,
    shade,
  }: {
    flip?: boolean
    uv?: 'polar' | 'planar'
    tile?: number
    shade?: (s: number) => number
  } = {},
): BufferGeometry {
  const at = (i: number, j: number): Vec3 => {
    const s = radii[j]!
    return [
      (outline.x[i]! + outline.nx[i]! * offset) * s,
      (outline.y[i]! + outline.ny[i]! * offset) * s,
      height(s),
    ]
  }
  return createGrid(outline.count, radii.length, at, {
    closeU: true,
    flip,
    uv: (i, j) => {
      if (uv === 'polar') return [(i / (outline.count - 1)) * 4, radii[j]!]
      const [x, y] = at(i, j)
      return [x / tile, y / tile]
    },
    ...(shade ? { shade: (_i: number, j: number) => shade(radii[j]!) } : {}),
  })
}

export interface PathPoint {
  readonly x: number
  readonly y: number
  /** Unit normal in the plane, pointing outward (left-hand side is inward). */
  readonly nx: number
  readonly ny: number
}

export interface TubeSection {
  /** Half thickness along the path normal and half width along Z. */
  readonly hn: number
  readonly hz: number
  readonly n: number
  /** Shift along the normal. */
  readonly shift?: number
}

/** Sweeps a varying rounded section along a planar path. */
export function createTube(
  path: readonly PathPoint[],
  section: (t: number, distance: number, total: number) => TubeSection,
  {
    segments = 40,
    tile = 0.012,
    shade,
    displace,
  }: {
    segments?: number
    tile?: number
    shade?: (t: number, angle: number) => number
    /** Extra offset along the section normal, in metres. */
    displace?: (t: number, distance: number, angle: number) => number
  } = {},
): BufferGeometry {
  let total = 0
  const distance = path.map((point, i) => {
    const before = path[i - 1]
    if (before) total += Math.hypot(point.x - before.x, point.y - before.y)
    return total
  })
  const sections = path.map((_, i) => section(distance[i]! / total, distance[i]!, total))
  const angle = (j: number) => (j / segments) * TAU
  const widest = sections.reduce((max, s) => Math.max(max, s.hn + s.hz), 0) * 4
  const kv = repeats(widest, tile)
  return createGrid(
    path.length,
    segments + 1,
    (i, j) => {
      const point = path[i]!
      const s = sections[i]!
      const a = angle(j)
      const [n, z] = sectionPoint(a, s.hn, s.hz, s.n)
      const extra = displace ? displace(distance[i]! / total, distance[i]!, a) : 0
      const dn = n + (s.shift ?? 0) + Math.cos(a) * extra
      return [point.x + point.nx * dn, point.y + point.ny * dn, z + Math.sin(a) * extra]
    },
    {
      closeV: true,
      uv: (i, j) => [distance[i]! / tile, (j / segments) * kv],
      ...(shade ? { shade: (i: number, j: number) => shade(distance[i]! / total, angle(j)) } : {}),
    },
  )
}

/** 0 at the ends of a path, 1 once `radius` away: closes a tube with a round cap. */
export function roundCap(distance: number, total: number, radius: number): number {
  const d = Math.min(distance, total - distance) / radius
  if (d >= 1) return 1
  return Math.sqrt(Math.max(0, 1 - (1 - d) ** 2))
}

/** Samples 0..1 with extra density near both ends, so round caps stay round. */
export function easedSteps(count: number, density = 0.75): number[] {
  return Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1)
    return t + (density / TAU) * -Math.sin(t * TAU)
  })
}

/** A disc with rounded edges, axis along Z, centred on the origin. */
export function createPuck(
  radius: number,
  height: number,
  bevel: number,
  segments = 48,
): BufferGeometry {
  const half = height / 2
  const outline = createOutline(radius, radius, 2, segments)
  const profile = filletPath(
    [
      [-radius, -half],
      [0, -half, bevel],
      [0, half, bevel],
      [-radius, half],
    ],
    { steps: 5 },
  )
  return createLoft(outline, profile)
}

/** A slab with a superellipse footprint and rounded edges, centred on the origin. */
export function createSlab(
  a: number,
  b: number,
  n: number,
  height: number,
  bevel: number,
  segments = 64,
): BufferGeometry {
  const half = height / 2
  const outline = createOutline(a, b, n, segments)
  // The centre is reached by scaling, because an offset curve would fold over itself.
  const rim = filletPath(
    [
      [-bevel * 2, -half],
      [0, -half, bevel],
      [0, half, bevel],
      [-bevel * 2, half],
    ],
    { steps: 5 },
  )
  const rows: { o: number; z: number; s: number }[] = [
    { o: -bevel * 2, z: -half, s: 0 },
    ...rim.map(([o, z]) => ({ o, z, s: 1 })),
    { o: -bevel * 2, z: half, s: 0 },
  ]
  return createGrid(
    outline.count,
    rows.length,
    (i, j) => {
      const { o, z, s } = rows[j]!
      return [(outline.x[i]! + outline.nx[i]! * o) * s, (outline.y[i]! + outline.ny[i]! * o) * s, z]
    },
    { closeU: true },
  )
}
