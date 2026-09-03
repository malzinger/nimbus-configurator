import { LatheGeometry, Vector2 } from 'three'

/**
 * A cylinder with filleted edges ("puck"), axis along +Y, centred at the
 * origin. Built as a lathe so the fillet is real geometry that catches
 * highlights instead of a normal-map fake.
 */
export function createPuckGeometry(
  radius: number,
  height: number,
  bevel: number,
  segments = 64,
  bevelSegments = 6,
): LatheGeometry {
  const half = height / 2
  const b = Math.min(bevel, radius, half)
  const points: Vector2[] = [new Vector2(0, -half)]
  for (let i = 0; i <= bevelSegments; i++) {
    const a = -Math.PI / 2 + (i / bevelSegments) * (Math.PI / 2)
    points.push(new Vector2(radius - b + Math.cos(a) * b, -half + b + Math.sin(a) * b))
  }
  for (let i = 0; i <= bevelSegments; i++) {
    const a = (i / bevelSegments) * (Math.PI / 2)
    points.push(new Vector2(radius - b + Math.cos(a) * b, half - b + Math.sin(a) * b))
  }
  points.push(new Vector2(0, half))
  return new LatheGeometry(points, segments)
}
