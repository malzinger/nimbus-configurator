import {
  CanvasTexture,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RGBAFormat,
  RepeatWrapping,
  SRGBColorSpace,
  UnsignedByteType,
  type Texture,
} from 'three'

/** Tiny seeded PRNG so every surface is identical on every load (and in snapshots). */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Converts a tiling height field into a tangent-space normal map. */
function normalMapFromHeight(height: Float32Array, size: number, strength: number): DataTexture {
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y++) {
    const up = ((y + 1) % size) * size
    const down = ((y - 1 + size) % size) * size
    for (let x = 0; x < size; x++) {
      const right = (x + 1) % size
      const left = (x - 1 + size) % size
      const dx = (height[y * size + left]! - height[y * size + right]!) * strength
      const dy = (height[down + x]! - height[up + x]!) * strength
      const inverse = 1 / Math.hypot(dx, dy, 1)
      const k = (y * size + x) * 4
      data[k] = Math.round((dx * inverse * 0.5 + 0.5) * 255)
      data[k + 1] = Math.round((dy * inverse * 0.5 + 0.5) * 255)
      data[k + 2] = Math.round((inverse * 0.5 + 0.5) * 255)
      data[k + 3] = 255
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat, UnsignedByteType)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
}

/** Smooth tiling value noise at a given cell count. */
function valueNoise(size: number, cells: number, random: () => number): Float32Array {
  const lattice = Float32Array.from({ length: cells * cells }, random)
  const out = new Float32Array(size * size)
  const fade = (t: number) => t * t * (3 - 2 * t)
  for (let y = 0; y < size; y++) {
    const gy = (y / size) * cells
    const y0 = Math.floor(gy)
    const fy = fade(gy - y0)
    const row0 = (y0 % cells) * cells
    const row1 = ((y0 + 1) % cells) * cells
    for (let x = 0; x < size; x++) {
      const gx = (x / size) * cells
      const x0 = Math.floor(gx)
      const fx = fade(gx - x0)
      const c0 = x0 % cells
      const c1 = (x0 + 1) % cells
      const a = lattice[row0 + c0]! * (1 - fx) + lattice[row0 + c1]! * fx
      const b = lattice[row1 + c0]! * (1 - fx) + lattice[row1 + c1]! * fx
      out[y * size + x] = a * (1 - fy) + b * fy
    }
  }
  return out
}

/**
 * Leather: every pebble is a Voronoi cell with a rounded top and a crease
 * around it, which is what pressed full-grain hide looks like up close.
 */
export function createLeatherNormal(size = 512, cells = 26, seed = 11): DataTexture {
  const random = mulberry32(seed)
  const px = new Float32Array(cells * cells)
  const py = new Float32Array(cells * cells)
  for (let i = 0; i < cells * cells; i++) {
    px[i] = 0.12 + random() * 0.76
    py[i] = 0.12 + random() * 0.76
  }
  const undulation = valueNoise(size, 7, random)
  const pores = valueNoise(size, 128, random)
  const height = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const gy = (y / size) * cells
    const cy = Math.floor(gy)
    for (let x = 0; x < size; x++) {
      const gx = (x / size) * cells
      const cx = Math.floor(gx)
      let f1 = 9
      let f2 = 9
      for (let oy = -1; oy <= 1; oy++) {
        const row = ((cy + oy + cells) % cells) * cells
        for (let ox = -1; ox <= 1; ox++) {
          const k = row + ((cx + ox + cells) % cells)
          const dx = cx + ox + px[k]! - gx
          const dy = cy + oy + py[k]! - gy
          const d = dx * dx + dy * dy
          if (d < f1) {
            f2 = f1
            f1 = d
          } else if (d < f2) {
            f2 = d
          }
        }
      }
      const edge = Math.min(1, (Math.sqrt(f2) - Math.sqrt(f1)) * 3.2)
      const i = y * size + x
      height[i] = Math.sqrt(edge) * 0.8 + undulation[i]! * 0.7 + pores[i]! * 0.12
    }
  }
  return normalMapFromHeight(height, size, 2.4)
}

/** Short brushed fibres for velour. */
export function createVelourNormal(size = 256, seed = 23): DataTexture {
  const random = mulberry32(seed)
  const fine = valueNoise(size, 128, random)
  const clumps = valueNoise(size, 40, random)
  const height = new Float32Array(size * size)
  for (let i = 0; i < height.length; i++) height[i] = fine[i]! * 0.7 + clumps[i]! * 0.9
  return normalMapFromHeight(height, size, 2.2)
}

/** Bead-blasted metal: even, very fine sparkle. */
export function createBlastNormal(size = 256, seed = 5): DataTexture {
  const random = mulberry32(seed)
  const a = valueNoise(size, 128, random)
  const b = valueNoise(size, 64, random)
  const height = new Float32Array(size * size)
  for (let i = 0; i < height.length; i++) height[i] = a[i]! * 0.7 + b[i]! * 0.5
  return normalMapFromHeight(height, size, 1.5)
}

/** Turning marks: grooves that only vary along V, so polar UVs make circles. */
export function createTurnedNormal(size = 512, seed = 31): DataTexture {
  const random = mulberry32(seed)
  const line = new Float32Array(size)
  for (let y = 0; y < size; y++) line[y] = random()
  const height = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    const value = line[y]! * 0.6 + line[(y + 1) % size]! * 0.4
    height.fill(value, y * size, (y + 1) * size)
  }
  return normalMapFromHeight(height, size, 0.55)
}

/** Plain weave for the acoustic cloth. */
export function createWeaveNormal(size = 256, threads = 16): DataTexture {
  const height = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const gx = (x / size) * threads
      const gy = (y / size) * threads
      const over = (Math.floor(gx) + Math.floor(gy)) % 2 === 0
      const u = Math.sin((gx % 1) * Math.PI)
      const v = Math.sin((gy % 1) * Math.PI)
      height[y * size + x] = over ? u ** 0.6 * (0.55 + 0.45 * v) : v ** 0.6 * (0.55 + 0.45 * u)
    }
  }
  return normalMapFromHeight(height, size, 3)
}

export interface SurfaceTextures {
  readonly leather: Texture
  readonly velour: Texture
  readonly blast: Texture
  readonly turned: Texture
  readonly weave: Texture
}

let shared: SurfaceTextures | null = null

/** Generated once per page; the samples in the dock and the product share them. */
export function surfaceTextures(): SurfaceTextures {
  shared ??= {
    leather: createLeatherNormal(),
    velour: createVelourNormal(),
    blast: createBlastNormal(),
    turned: createTurnedNormal(),
    weave: createWeaveNormal(),
  }
  return shared
}

export interface LabelTextureOptions {
  text: string
  color: string
  weight?: number
  letterSpacing?: number
}

export const LABEL_FONT = '"Instrument Sans Variable", "Instrument Sans", system-ui, sans-serif'

/** Text on a transparent 4:1 canvas, used for the engraving and the brand mark. */
export function createLabelTexture({
  text,
  color,
  weight = 600,
  letterSpacing = 6,
}: LabelTextureOptions): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas not available')
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.letterSpacing = `${letterSpacing}px`
  // Shrink long names instead of squeezing the letters together.
  let size = 148
  do {
    ctx.font = `${weight} ${size}px ${LABEL_FONT}`
    size -= 4
  } while (ctx.measureText(text).width > canvas.width - 72 && size > 40)
  ctx.fillText(text, canvas.width / 2 + letterSpacing / 2, canvas.height / 2 + 6)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 16
  return texture
}

/** Soft-edged light panel: bright core, long falloff, like a real softbox. */
export function createSoftboxTexture(size = 256, edge = 0.2): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas not available')
  const image = ctx.createImageData(size, size)
  const ramp = (t: number) => {
    const d = Math.min(t, 1 - t) / edge
    const s = Math.min(1, Math.max(0, d))
    return s * s * (3 - 2 * s)
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = Math.round(255 * ramp((x + 0.5) / size) * ramp((y + 0.5) / size))
      image.data.set([v, v, v, 255], (y * size + x) * 4)
    }
  }
  ctx.putImageData(image, 0, 0)
  return new CanvasTexture(canvas)
}

/** Dark in the middle, bright further out: the floor as the product reflects it. */
export function createFloorFalloff(size = 256): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas not available')
  const half = size / 2
  const gradient = ctx.createRadialGradient(half, half, 0, half, half, half)
  gradient.addColorStop(0, '#2c2c2c')
  gradient.addColorStop(0.09, '#4a4a4a')
  gradient.addColorStop(0.26, '#c4c4c4')
  gradient.addColorStop(0.45, '#ffffff')
  gradient.addColorStop(1, '#8c8c8c')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  return new CanvasTexture(canvas)
}

let flat: DataTexture | null = null

/** A single pixel pointing straight up. */
export function flatNormal(): DataTexture {
  if (!flat) {
    flat = new DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1)
    flat.needsUpdate = true
  }
  return flat
}
