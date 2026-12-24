import { BufferGeometry, CapsuleGeometry, Matrix4, Quaternion, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { CUP, CUSHION, PLATE } from '../dimensions'
import { createGrid } from './grid'
import { createOutline, offsetPoint, outlinePoint, superRadius, type Outline } from './outline'
import { filletPath, type ProfilePoint } from './profile'
import {
  createDisc,
  createLoft,
  createPuck,
  createTube,
  roundCap,
  sectionPoint,
  easedSteps,
  type PathPoint,
} from './solids'

const TAU = Math.PI * 2

/** Where the straight wall turns into the shoulder, and how far the shoulder reaches. */
const WALL_TOP = 0.0076
const SHOULDER_WIDTH = 0.0098
const SHOULDER_TOP = 0.0225
const WALL_DRAFT = 0.0006

/** Outward offset of the shell's side at height z, used to lay details onto the wall. */
export function wallOffset(z: number): number {
  if (z <= WALL_TOP) return -WALL_DRAFT * (1 - Math.max(0, z) / WALL_TOP) ** 2
  const n = 2.4
  const t = Math.min(1, (z - WALL_TOP) / (SHOULDER_TOP - WALL_TOP))
  return -SHOULDER_WIDTH * (1 - (1 - t ** n) ** (1 / n))
}

export function createCupOutline(segments = 168): Outline {
  return createOutline(CUP.a, CUP.b, CUP.n, segments)
}

/** The visible body: rolled back edge, drafted wall, soft shoulder, groove for the ring. */
export function createShell(outline: Outline): BufferGeometry {
  const back = filletPath([
    [-0.006, 0],
    [-WALL_DRAFT, 0, 0.0007],
    [wallOffset(0.003), 0.003],
  ]).slice(0, -1)
  const wall: ProfilePoint[] = [0.0022, 0.0036, 0.005, 0.0064].map((z) => [wallOffset(z), z])
  const shoulder: ProfilePoint[] = []
  const steps = 26
  for (let i = 0; i <= steps; i++) {
    const [w, h] = sectionPoint(
      (i / steps) * (Math.PI / 2),
      SHOULDER_WIDTH,
      SHOULDER_TOP - WALL_TOP,
      2.4,
    )
    shoulder.push([w - SHOULDER_WIDTH, WALL_TOP + h])
  }
  const lip = filletPath([
    [-SHOULDER_WIDTH, SHOULDER_TOP],
    [-0.0107, SHOULDER_TOP, 0.0003],
    [-0.0107, 0.0195],
  ]).slice(1)
  return createLoft(outline, [...back, ...wall, ...shoulder, ...lip])
}

/** Diamond-cut trim between shoulder and face plate. */
export function createRing(outline: Outline): BufferGeometry {
  return createLoft(
    outline,
    filletPath(
      [
        [-0.0109, 0.0195],
        [-0.0109, 0.02295, 0.00022],
        [-0.0115, 0.02295, 0.00022],
        [-0.01275, 0.0217, 0.00015],
        [-0.01275, 0.0195],
      ],
      { closed: true, steps: 5 },
    ),
    { closed: true },
  )
}

/** Height of the dished face plate at a point near its centre. */
export function plateHeight(x: number, y: number): number {
  const r = superRadius(CUP.a - PLATE.inset, CUP.b - PLATE.inset, CUP.n, Math.atan2(y, x))
  const s = Math.min(1, Math.hypot(x, y) / r)
  return PLATE.centreZ + (PLATE.rimZ - PLATE.centreZ) * s * s
}

export function createPlate(outline: Outline): BufferGeometry {
  const radii = [1, 0.998, 0.995, 0.99, 0.98]
  for (let i = 1; i <= 24; i++) radii.push(0.98 * (1 - i / 24))
  return createDisc(
    outline,
    -PLATE.inset - 0.00015,
    radii,
    (s) => {
      const dish = PLATE.centreZ + (PLATE.rimZ - PLATE.centreZ) * s * s
      const edge = s > 0.99 ? ((s - 0.99) / 0.01) ** 2 * 0.0003 : 0
      return dish - edge
    },
    { shade: (s) => (s > 0.985 ? 0.7 : 1) },
  )
}

/** Dark spacer that reads as a shadow gap between shell and driver plate. */
export function createGap(outline: Outline): BufferGeometry {
  return createLoft(
    outline,
    [
      [-0.0032, -0.0018],
      [-0.0032, 0.0006],
    ],
    { shade: () => 0.5 },
  )
}

/** The plate that carries driver and cushion. */
export function createBaffle(outline: Outline): BufferGeometry {
  return createLoft(
    outline,
    filletPath(
      [
        [-0.0145, -0.0042],
        [-0.0003, -0.0042, 0.0008],
        [-0.0003, -0.0012, 0.0005],
        [-0.0145, -0.0012],
      ],
      { closed: true },
    ),
    { closed: true, shade: (_j, [o]) => (o < -0.003 ? 0.55 : 1) },
  )
}

const SEAM_ANGLE = -0.78
const SEAM_DEPTH = 0.00075

function cushionPoint(phi: number, u: number): { o: number; z: number } {
  // Boxy towards the plate, plump towards the head.
  const [w, h] = sectionPoint(
    phi,
    CUSHION.halfWidth,
    CUSHION.halfHeight,
    Math.sin(phi) > 0 ? 3.2 : 2.25,
  )
  let distance = Math.abs(((((phi - SEAM_ANGLE) % TAU) + TAU + Math.PI) % TAU) - Math.PI)
  distance = Math.min(distance, TAU - distance)
  const seam = Math.exp(-((distance / 0.055) ** 2)) * SEAM_DEPTH
  // Leather is never perfectly even: soft creases gather on the inner edge.
  const inner = Math.max(0, -Math.cos(phi)) * Math.max(0, -Math.sin(phi) + 0.25)
  const crease =
    (Math.sin(u * TAU * 13 + 1.7) * 0.5 +
      Math.sin(u * TAU * 29 + 0.4) * 0.35 +
      Math.sin(u * TAU * 47 + 2.9) * 0.2) *
    0.00016 *
    inner
  const scale = 1 - (seam - crease) / CUSHION.halfWidth
  return { o: CUSHION.offset + w * scale, z: CUSHION.z + h * scale }
}

/** Ear cushion with a sewn seam on the outer edge. */
export function createCushion(outline: Outline, tile: number): BufferGeometry {
  const rows = 73
  const ku = Math.round(outline.length / tile)
  const kv = Math.round(((CUSHION.halfWidth + CUSHION.halfHeight) * 3.3) / tile)
  // Rows bunch up around the seam so the groove is real geometry.
  const angles = Array.from({ length: rows }, (_, j) => {
    const t = j / (rows - 1)
    return SEAM_ANGLE + TAU * (t - (0.8 / TAU) * Math.sin(t * TAU))
  })
  return createGrid(
    outline.count,
    rows,
    (i, j) => {
      const { o, z } = cushionPoint(angles[j]!, i / (outline.count - 1))
      const [x, y] = offsetPoint(outline, i, o)
      return [x, y, z]
    },
    {
      closeU: true,
      closeV: true,
      uv: (i, j) => [(i / (outline.count - 1)) * ku, (j / (rows - 1)) * kv],
      shade: (_i, j) => {
        const phi = angles[j]!
        const depth = (Math.sin(phi) + 1) / 2
        const inside = Math.max(0, -Math.cos(phi))
        const seam = Math.exp(-(((phi - SEAM_ANGLE) / 0.07) ** 2))
        const seamEnd = Math.exp(-(((phi - SEAM_ANGLE - TAU) / 0.07) ** 2))
        return (
          (1 - 0.72 * inside * depth ** 1.2) *
          (1 - 0.45 * Math.max(0, depth - 0.75) * 4 * Math.max(0, Math.cos(phi))) *
          (1 - 0.5 * Math.max(seam, seamEnd))
        )
      },
    },
  )
}

/** Individual thread stitches along the cushion seam. */
export function createStitches(outline: Outline, spacing = 0.0027): BufferGeometry {
  const count = Math.round(outline.length / spacing)
  const thread = new CapsuleGeometry(0.00021, spacing * 0.5, 3, 6)
  const parts: BufferGeometry[] = []
  const up = new Vector3(0, 1, 0)
  const tangent = new Vector3()
  const matrix = new Matrix4()
  const phi = SEAM_ANGLE + 0.115
  for (let k = 0; k < count; k++) {
    const i = Math.round((k / count) * (outline.count - 1))
    const next = (i + 1) % (outline.count - 1)
    const { o, z } = cushionPoint(phi, i / (outline.count - 1))
    tangent.set(outline.x[next]! - outline.x[i]!, outline.y[next]! - outline.y[i]!, 0).normalize()
    // A slight slant, as thread is pulled through leather.
    tangent.z = 0.18
    tangent.normalize()
    matrix.compose(
      new Vector3(
        outline.x[i]! + outline.nx[i]! * (o + 0.00006),
        outline.y[i]! + outline.ny[i]! * (o + 0.00006),
        z,
      ),
      new Quaternion().setFromUnitVectors(up, tangent),
      new Vector3(1, 1, 1),
    )
    parts.push(thread.clone().applyMatrix4(matrix))
  }
  const merged = mergeGeometries(parts)
  thread.dispose()
  parts.forEach((part) => part.dispose())
  return merged
}

/** Acoustic cloth in front of the driver, facing the ear. */
export function createCloth(outline: Outline): BufferGeometry {
  const radii = Array.from({ length: 14 }, (_, i) => 1 - i / 13)
  return createDisc(outline, -0.0152, radii, (s) => -0.0072 - 0.0016 * (1 - s * s), {
    flip: true,
    uv: 'planar',
    tile: 0.006,
    shade: (s) => 0.95 - 0.6 * s ** 3,
  })
}

/** A rounded patch that follows the curved side of the shell. */
export function createWallPatch(
  angle: number,
  z: number,
  halfLength: number,
  halfHeight: number,
  { n = 2, lift = 0.00005 }: { n?: number; lift?: number } = {},
): BufferGeometry {
  const around = 41
  const rings = 5
  const base = outlinePoint(CUP.a, CUP.b, CUP.n, angle)
  const radius = Math.hypot(base.x, base.y)
  return createGrid(
    around,
    rings,
    (i, j) => {
      const s = 1 - j / (rings - 1)
      const [p, q] = sectionPoint((i / (around - 1)) * TAU, halfLength * s, halfHeight * s, n)
      const point = outlinePoint(CUP.a, CUP.b, CUP.n, angle + p / radius)
      const o = wallOffset(z + q) + lift
      return [point.x + point.nx * o, point.y + point.ny * o, z + q]
    },
    { closeU: true },
  )
}

/** Knurled volume wheel, axis along Z. */
export function createWheel(radius = 0.0076, height = 0.0052): BufferGeometry {
  const teeth = 54
  const around = teeth * 6 + 1
  const profile = filletPath(
    [
      [-radius, -height / 2],
      [0, -height / 2, 0.0006],
      [0, height / 2, 0.0006],
      [-radius, height / 2],
    ],
    { steps: 4 },
  )
  return createGrid(
    around,
    profile.length,
    (i, j) => {
      const [o, z] = profile[j]!
      const angle = (i / (around - 1)) * TAU
      const ridge = Math.abs(((i / 6) % 1) * 2 - 1)
      const depth = o > -0.0005 && Math.abs(z) < height / 2 - 0.0005 ? ridge * 0.00026 : 0
      const r = radius + o - depth
      return [Math.cos(angle) * r, Math.sin(angle) * r, z]
    },
    { closeU: true },
  )
}

/** Fork that holds the cup at front and back. */
export function createYoke(): BufferGeometry {
  const reach = 0.12
  const path: PathPoint[] = easedSteps(120, 0.6).map((t) => {
    const angle = -reach + t * (Math.PI + reach * 2)
    const point = outlinePoint(CUP.a, CUP.b, CUP.n, angle)
    const gap = 0.0044
    return { ...point, x: point.x + point.nx * gap, y: point.y + point.ny * gap }
  })
  return createTube(
    path,
    (t, distance, total) => {
      const cap = roundCap(distance, total, 0.0042)
      const crown = Math.sin(t * Math.PI) ** 2
      return { hn: (0.00125 + 0.0004 * crown) * cap, hz: (0.0042 - 0.0004 * crown) * cap, n: 3.6 }
    },
    { segments: 28 },
  )
}

/** Pivot bearing between yoke and cup, axis along X. */
export function createPivot(): BufferGeometry {
  return createPuck(0.0046, 0.0046, 0.0004, 40).rotateY(Math.PI / 2)
}

/** Slotted screw head on the pivot, axis along X. */
export function createScrew(): BufferGeometry {
  const head = createPuck(0.0021, 0.0008, 0.00025, 28)
  return head.rotateY(Math.PI / 2)
}

/** A flat text carrier that follows the dish of the face plate. */
export function createPlateLabel(width: number, height: number): BufferGeometry {
  const nu = 25
  const nv = 9
  return createGrid(
    nu,
    nv,
    (i, j) => {
      const x = (i / (nu - 1) - 0.5) * width
      const y = (j / (nv - 1) - 0.5) * height
      return [x, y, plateHeight(x, y) + 0.00006]
    },
    { uv: (i, j) => [i / (nu - 1), j / (nv - 1)] },
  )
}
