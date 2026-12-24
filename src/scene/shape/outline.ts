/**
 * A closed superellipse in the XY plane, resampled to equal arc length so that
 * texture grain keeps the same size all the way round. n = 2 is an ellipse,
 * larger values get squarer.
 */
export interface Outline {
  readonly a: number
  readonly b: number
  readonly n: number
  /** Sample count including the duplicated seam vertex. */
  readonly count: number
  readonly length: number
  readonly x: Float32Array
  readonly y: Float32Array
  /** Outward unit normal in the plane. */
  readonly nx: Float32Array
  readonly ny: Float32Array
}

/** Radius of the superellipse in the direction of `angle`. */
export function superRadius(a: number, b: number, n: number, angle: number): number {
  const c = Math.abs(Math.cos(angle) / a) ** n
  const s = Math.abs(Math.sin(angle) / b) ** n
  return (c + s) ** (-1 / n)
}

export function outlinePoint(
  a: number,
  b: number,
  n: number,
  angle: number,
): { x: number; y: number; nx: number; ny: number } {
  const r = superRadius(a, b, n, angle)
  const x = Math.cos(angle) * r
  const y = Math.sin(angle) * r
  // Gradient of |x/a|^n + |y/b|^n.
  const gx = (Math.sign(x) * Math.abs(x / a) ** (n - 1)) / a
  const gy = (Math.sign(y) * Math.abs(y / b) ** (n - 1)) / b
  const length = Math.hypot(gx, gy)
  return { x, y, nx: gx / length, ny: gy / length }
}

/** The seam starts at the bottom, where it is hardest to see. */
export function createOutline(a: number, b: number, n: number, segments: number): Outline {
  const fine = 4096
  const start = -Math.PI / 2
  const cumulative = new Float64Array(fine + 1)
  let previous = outlinePoint(a, b, n, start)
  for (let i = 1; i <= fine; i++) {
    const point = outlinePoint(a, b, n, start + (i / fine) * Math.PI * 2)
    cumulative[i] = cumulative[i - 1]! + Math.hypot(point.x - previous.x, point.y - previous.y)
    previous = point
  }
  const length = cumulative[fine]!
  const count = segments + 1
  const x = new Float32Array(count)
  const y = new Float32Array(count)
  const nx = new Float32Array(count)
  const ny = new Float32Array(count)
  let cursor = 0
  for (let i = 0; i < count; i++) {
    const target = (i % segments) * (length / segments)
    if (i === segments) cursor = 0
    while (cursor < fine - 1 && cumulative[cursor + 1]! < target) cursor++
    const span = cumulative[cursor + 1]! - cumulative[cursor]!
    const t = span > 0 ? (target - cumulative[cursor]!) / span : 0
    const point = outlinePoint(a, b, n, start + ((cursor + t) / fine) * Math.PI * 2)
    x[i] = point.x
    y[i] = point.y
    nx[i] = point.nx
    ny[i] = point.ny
  }
  return { a, b, n, count, length, x, y, nx, ny }
}

/**
 * Outline point `i` moved outward by `offset`. Far inside, a true parallel
 * curve would crease at the corners, so it eases into a smaller, rounder
 * superellipse instead.
 */
export function offsetPoint(
  { a, b, n, x, y, nx, ny }: Outline,
  i: number,
  offset: number,
): readonly [x: number, y: number] {
  const px = x[i]!
  const py = y[i]!
  const parallelX = px + nx[i]! * offset
  const parallelY = py + ny[i]! * offset
  const depth = Math.min(1, Math.max(0, (-offset - 0.004) / 0.0125))
  if (depth === 0) return [parallelX, parallelY]
  const t = depth * depth * (3 - 2 * depth)
  const angle = Math.atan2(py, px)
  const r = superRadius(a + offset, b + offset, n - 0.25 * t, angle)
  return [
    parallelX + (Math.cos(angle) * r - parallelX) * t,
    parallelY + (Math.sin(angle) * r - parallelY) * t,
  ]
}
