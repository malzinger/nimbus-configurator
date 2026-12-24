import { BufferAttribute, BufferGeometry } from 'three'

export type Vec3 = readonly [number, number, number]

export interface GridOptions {
  /** First and last column share the same position (rings, tubes). */
  closeU?: boolean
  /** First and last row share the same position (closed cross-sections). */
  closeV?: boolean
  /** Reverse the winding when u × v would point into the body. */
  flip?: boolean
  uv?: (i: number, j: number) => readonly [number, number]
  /** Baked occlusion per vertex, 1 = fully lit. */
  shade?: (i: number, j: number) => number
}

/**
 * Turns a function over an nu × nv lattice into an indexed mesh. Normals come
 * from central differences of the surface itself, so dense samples around a
 * fillet give a crisp highlight and long flats stay flat.
 */
export function createGrid(
  nu: number,
  nv: number,
  at: (i: number, j: number) => Vec3,
  { closeU = false, closeV = false, flip = false, uv, shade }: GridOptions = {},
): BufferGeometry {
  const count = nu * nv
  const position = new Float32Array(count * 3)
  const normal = new Float32Array(count * 3)
  const uvs = new Float32Array(count * 2)
  const color = new Float32Array(count * 3)

  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const k = j * nu + i
      position.set(at(i, j), k * 3)
      uvs.set(uv ? uv(i, j) : [i / (nu - 1), j / (nv - 1)], k * 2)
      const light = shade ? shade(i, j) : 1
      color.set([light, light, light], k * 3)
    }
  }

  const prev = (index: number, size: number, closed: boolean) =>
    index > 0 ? index - 1 : closed ? size - 2 : 0
  const next = (index: number, size: number, closed: boolean) =>
    index < size - 1 ? index + 1 : closed ? 1 : size - 1

  const degenerate: number[] = []
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const u0 = (j * nu + prev(i, nu, closeU)) * 3
      const u1 = (j * nu + next(i, nu, closeU)) * 3
      const v0 = (prev(j, nv, closeV) * nu + i) * 3
      const v1 = (next(j, nv, closeV) * nu + i) * 3
      const ux = position[u1]! - position[u0]!
      const uy = position[u1 + 1]! - position[u0 + 1]!
      const uz = position[u1 + 2]! - position[u0 + 2]!
      const vx = position[v1]! - position[v0]!
      const vy = position[v1 + 1]! - position[v0 + 1]!
      const vz = position[v1 + 2]! - position[v0 + 2]!
      let x = uy * vz - uz * vy
      let y = uz * vx - ux * vz
      let z = ux * vy - uy * vx
      const length = Math.hypot(x, y, z)
      if (length < 1e-14) {
        degenerate.push(j * nu + i)
        continue
      }
      const s = (flip ? -1 : 1) / length
      x *= s
      y *= s
      z *= s
      normal.set([x, y, z], (j * nu + i) * 3)
    }
  }

  // Poles collapse to a point: borrow the average normal of the next row.
  for (const k of degenerate) {
    const j = Math.floor(k / nu)
    const row = j === 0 ? 1 : j - 1
    let x = 0
    let y = 0
    let z = 0
    for (let i = 0; i < nu; i++) {
      const n = (row * nu + i) * 3
      x += normal[n]!
      y += normal[n + 1]!
      z += normal[n + 2]!
    }
    const length = Math.hypot(x, y, z) || 1
    normal.set([x / length, y / length, z / length], k * 3)
  }

  const index = new Uint32Array((nu - 1) * (nv - 1) * 6)
  let cursor = 0
  for (let j = 0; j < nv - 1; j++) {
    for (let i = 0; i < nu - 1; i++) {
      const a = j * nu + i
      const b = a + 1
      const c = a + nu
      const d = c + 1
      index.set(flip ? [a, c, b, b, c, d] : [a, b, c, b, d, c], cursor)
      cursor += 6
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(position, 3))
  geometry.setAttribute('normal', new BufferAttribute(normal, 3))
  geometry.setAttribute('uv', new BufferAttribute(uvs, 2))
  geometry.setAttribute('color', new BufferAttribute(color, 3))
  geometry.setIndex(new BufferAttribute(index, 1))
  return geometry
}
