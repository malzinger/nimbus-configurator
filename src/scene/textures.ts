import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'

/** Tiny seeded PRNG so the grain is identical on every load (and in snapshots). */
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

function context2d(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas not available')
  return [canvas, ctx]
}

function noiseLayer(size: number, random: () => number): HTMLCanvasElement {
  const [canvas, ctx] = context2d(size)
  const image = ctx.createImageData(size, size)
  for (let i = 0; i < image.data.length; i += 4) {
    const v = Math.floor(random() * 256)
    image.data[i] = v
    image.data[i + 1] = v
    image.data[i + 2] = v
    image.data[i + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
  return canvas
}

/**
 * Multi-octave value noise used as a bump map: a cheap, asset-free stand-in
 * for scanned leather or fabric grain.
 */
export function createGrainTexture(size = 256, repeat = 5, seed = 7): CanvasTexture {
  const random = mulberry32(seed)
  const [canvas, ctx] = context2d(size)
  ctx.fillStyle = '#808080'
  ctx.fillRect(0, 0, size, size)
  ctx.imageSmoothingEnabled = true
  const octaves: ReadonlyArray<readonly [number, number]> = [
    [16, 0.5],
    [32, 0.35],
    [64, 0.25],
    [128, 0.15],
    [256, 0.08],
  ]
  for (const [resolution, alpha] of octaves) {
    ctx.globalAlpha = alpha
    ctx.drawImage(noiseLayer(resolution, random), 0, 0, size, size)
  }
  ctx.globalAlpha = 1
  const texture = new CanvasTexture(canvas)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.repeat.set(repeat, repeat)
  return texture
}

export interface LabelTextureOptions {
  text: string
  color: string
  weight?: number
  letterSpacing?: number
}

/** Text on a transparent 4:1 canvas, used for the engraving and the brand mark. */
export function createLabelTexture({
  text,
  color,
  weight = 600,
  letterSpacing = 8,
}: LabelTextureOptions): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas not available')
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = `${weight} 132px "Inter Variable", Inter, system-ui, sans-serif`
  ctx.letterSpacing = `${letterSpacing}px`
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 6, canvas.width - 80)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 8
  return texture
}
