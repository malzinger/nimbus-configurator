/** A point of a cross-section: `o` = distance outward from the outline, `z` = height. */
export type ProfilePoint = readonly [o: number, z: number]
/** Corner of a cross-section with an optional fillet radius. */
export type ProfileCorner = readonly [o: number, z: number, radius?: number]

/**
 * Rounds the corners of a polyline with true arcs. Straight runs keep a sample
 * right next to each arc, so shading stays flat up to the edge.
 */
export function filletPath(
  corners: readonly ProfileCorner[],
  { closed = false, steps = 6 }: { closed?: boolean; steps?: number } = {},
): ProfilePoint[] {
  const points: ProfilePoint[] = []
  const size = corners.length
  for (let i = 0; i < size; i++) {
    const [px, py, radius = 0] = corners[i]!
    const isEnd = !closed && (i === 0 || i === size - 1)
    if (isEnd || radius <= 0) {
      points.push([px, py])
      continue
    }
    const [ax, ay] = corners[(i - 1 + size) % size]!
    const [bx, by] = corners[(i + 1) % size]!
    const la = Math.hypot(ax - px, ay - py)
    const lb = Math.hypot(bx - px, by - py)
    const ux = (ax - px) / la
    const uy = (ay - py) / la
    const vx = (bx - px) / lb
    const vy = (by - py) / lb
    const half = Math.acos(Math.min(1, Math.max(-1, ux * vx + uy * vy))) / 2
    const tangent = Math.min(radius / Math.tan(half), la * 0.49, lb * 0.49)
    const r = tangent * Math.tan(half)
    // Arc centre on the bisector.
    const mx = ux + vx
    const my = uy + vy
    const ml = Math.hypot(mx, my) || 1
    const distance = r / Math.sin(half)
    const cx = px + (mx / ml) * distance
    const cy = py + (my / ml) * distance
    const a0 = Math.atan2(py + uy * tangent - cy, px + ux * tangent - cx)
    let sweep = Math.atan2(py + vy * tangent - cy, px + vx * tangent - cx) - a0
    if (sweep > Math.PI) sweep -= Math.PI * 2
    if (sweep < -Math.PI) sweep += Math.PI * 2
    // Holding samples just outside the arc keep the neighbouring flats flat.
    const hold = tangent * 0.04
    points.push([px + ux * (tangent + hold), py + uy * (tangent + hold)])
    for (let k = 0; k <= steps; k++) {
      const angle = a0 + (sweep * k) / steps
      points.push([cx + Math.cos(angle) * r, cy + Math.sin(angle) * r])
    }
    points.push([px + vx * (tangent + hold), py + vy * (tangent + hold)])
  }
  if (closed) points.push(points[0]!)
  return points
}

/** Splits long runs so per-vertex shading and curved outlines have samples to work with. */
export function subdivide(points: readonly ProfilePoint[], maxLength: number): ProfilePoint[] {
  const result: ProfilePoint[] = []
  points.forEach((point, i) => {
    const before = points[i - 1]
    if (before) {
      const steps = Math.ceil(Math.hypot(point[0] - before[0], point[1] - before[1]) / maxLength)
      for (let k = 1; k < steps; k++) {
        const t = k / steps
        result.push([
          before[0] + (point[0] - before[0]) * t,
          before[1] + (point[1] - before[1]) * t,
        ])
      }
    }
    result.push(point)
  })
  return result
}

/** Running length along a cross-section, for texture coordinates. */
export function arcLengths(points: readonly ProfilePoint[]): number[] {
  let total = 0
  return points.map((point, i) => {
    const before = points[i - 1]
    if (before) total += Math.hypot(point[0] - before[0], point[1] - before[1])
    return total
  })
}
