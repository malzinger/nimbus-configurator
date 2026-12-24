import { BoxGeometry, CylinderGeometry, type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { createGrid } from './grid'
import { createOutline } from './outline'
import { filletPath } from './profile'
import { createLoft, createPuck, createSlab } from './solids'

const TAU = Math.PI * 2
export const DRIVER_RADIUS = 0.0205

/** Metal frame of the driver. */
export function createBasket(): BufferGeometry {
  return createLoft(
    createOutline(DRIVER_RADIUS, DRIVER_RADIUS, 2, 96),
    filletPath(
      [
        [-0.0022, -0.0022],
        [0, -0.0022, 0.0005],
        [0, 0.0026, 0.0005],
        [-0.0062, 0.0052, 0.001],
        [-0.0068, 0.0046, 0.0004],
        [-0.0022, 0.0018, 0.0005],
      ],
      { closed: true },
    ),
    { closed: true },
  )
}

/** Diaphragm: domed centre and a ribbed surround, one continuous film. */
export function createDiaphragm(): BufferGeometry {
  const around = 289
  const rows = 64
  const rim = DRIVER_RADIUS - 0.0018
  const coil = 0.0088
  return createGrid(
    around,
    rows,
    (i, j) => {
      const r = rim * (1 - j / (rows - 1))
      const angle = (i / (around - 1)) * TAU
      let z: number
      if (r < coil) {
        z = -0.0026 * (1 - (r / coil) ** 2)
      } else {
        const t = (r - coil) / (rim - coil)
        z = -0.0021 * Math.sin(t * Math.PI)
        z -= Math.sin(angle * 48 + t * 5) * 0.00028 * Math.sin(t * Math.PI)
      }
      return [Math.cos(angle) * r, Math.sin(angle) * r, z]
    },
    { closeU: true, flip: true },
  )
}

export function createVoiceCoil(): BufferGeometry {
  return createLoft(
    createOutline(0.0092, 0.0092, 2, 64),
    filletPath(
      [
        [-0.0007, -0.0004],
        [0, -0.0004, 0.0002],
        [0, 0.0062, 0.0002],
        [-0.0007, 0.0062],
      ],
      { closed: true, steps: 3 },
    ),
    { closed: true },
  )
}

export function createMagnet(): BufferGeometry {
  const body = createPuck(0.0128, 0.0046, 0.0006, 64).translate(0, 0, 0.0076)
  const step = createPuck(0.0074, 0.0016, 0.0004, 48).translate(0, 0, 0.0106)
  const merged = mergeGeometries([body, step])
  body.dispose()
  step.dispose()
  return merged
}

/** Circuit board outline. */
export const createBoard = () => createSlab(0.0232, 0.0296, 2.35, 0.0009, 0.0002, 96)

/** Chips and connectors, merged into one mesh. */
export function createChips(): BufferGeometry {
  const parts = (
    [
      [0.0072, 0.0072, 0.0009, 0.0062, 0.0128],
      [0.0044, 0.0052, 0.0008, -0.0052, 0.0152],
      [0.003, 0.003, 0.0007, -0.0122, 0.0098],
      [0.0026, 0.0018, 0.0006, 0.0142, 0.0052],
      [0.0068, 0.0024, 0.0014, 0.0012, -0.0238],
      [0.0018, 0.0034, 0.0007, 0.0128, -0.0152],
      [0.0018, 0.0034, 0.0007, -0.0136, -0.0142],
    ] as const
  ).map(([w, h, d, x, y]) => new BoxGeometry(w, h, d).translate(x, y, 0.00045 + d / 2))
  const merged = mergeGeometries(parts)
  parts.forEach((part) => part.dispose())
  return merged
}

/** Tiny plated components around the chips. */
export function createPads(): BufferGeometry {
  const parts: BufferGeometry[] = []
  const add = (x: number, y: number, w = 0.0009, h = 0.0005) =>
    parts.push(new BoxGeometry(w, h, 0.0004).translate(x, y, 0.00062))
  for (let i = 0; i < 9; i++) add(-0.0168 + i * 0.0021, 0.0202, 0.0006, 0.0011)
  for (let i = 0; i < 6; i++) add(-0.0052 + i * 0.0021, 0.0072)
  for (let i = 0; i < 5; i++) add(0.0168, 0.0092 - i * 0.0017, 0.001, 0.0006)
  for (let i = 0; i < 7; i++) add(-0.0074 + i * 0.0024, -0.0196, 0.0007, 0.0012)
  for (const [x, y] of [
    [0, 0.0262],
    [0.0196, -0.0092],
    [-0.0196, -0.0092],
  ] as const) {
    parts.push(
      new CylinderGeometry(0.0014, 0.0014, 0.0005, 24).rotateX(Math.PI / 2).translate(x, y, 0.0006),
    )
  }
  const flat = parts.map((part) => part.toNonIndexed())
  const merged = mergeGeometries(flat)
  parts.forEach((part) => part.dispose())
  flat.forEach((part) => part.dispose())
  return merged
}

export const createBattery = () =>
  createSlab(0.0112, 0.0092, 5, 0.0044, 0.0011, 64).translate(0, -0.0062, 0.0029)
