import {
  CanvasTexture,
  FrontSide,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  type MeshStandardMaterial,
  type Object3D,
  type Texture,
} from 'three'
import type { LayerRefs } from '../layers'
import { flatNormal } from '../textures'

interface PixelImage {
  readonly data: Uint8Array
  readonly width: number
  readonly height: number
}

/** USDZ stores pictures, so generated pixel data is drawn into a canvas first. */
function toCanvasTexture(texture: Texture): Texture {
  const { data, width, height } = texture.image as PixelImage
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas not available')
  ctx.putImageData(new ImageData(new Uint8ClampedArray(data), width, height), 0, 0)
  const copy = new CanvasTexture(canvas)
  copy.wrapS = texture.wrapS
  copy.wrapT = texture.wrapT
  copy.repeat.copy(texture.repeat)
  copy.flipY = texture.flipY
  return copy
}

/**
 * Copy of the product as Quick Look needs it: assembled, without the hidden
 * inner parts, with one-sided materials and plain pictures as textures.
 */
export function createArModel(product: Object3D, layers: LayerRefs | null): Group {
  const inner = new Set<Object3D | null>([
    layers?.board.current ?? null,
    layers?.driver.current ?? null,
  ])
  const moving = new Set<Object3D | null>(
    layers ? Object.values(layers).map((layer) => layer.current) : [],
  )
  const textures = new Map<Texture, Texture>()
  const materials = new Map<MeshStandardMaterial, MeshStandardMaterial>()

  const pictureOf = (texture: Texture | null): Texture | null => {
    if (!texture || texture === flatNormal()) return null
    if (!('isDataTexture' in texture)) return texture
    const known = textures.get(texture) ?? toCanvasTexture(texture)
    textures.set(texture, known)
    return known
  }

  const materialOf = (source: MeshStandardMaterial): MeshStandardMaterial => {
    const known = materials.get(source)
    if (known) return known
    const physical = source instanceof MeshPhysicalMaterial ? source : null
    const material = new MeshPhysicalMaterial({
      color: source.color,
      roughness: source.roughness,
      metalness: source.metalness,
      clearcoat: physical?.clearcoat ?? 0,
      clearcoatRoughness: physical?.clearcoatRoughness ?? 0,
      emissive: source.emissive,
      map: source.map,
      normalMap: pictureOf(source.normalMap),
      normalScale: source.normalScale,
      transparent: source.transparent,
      side: FrontSide,
    })
    materials.set(source, material)
    return material
  }

  const copy = (node: Object3D): Object3D | null => {
    if (!node.visible || inner.has(node)) return null
    const result =
      node instanceof Mesh
        ? new Mesh(node.geometry, materialOf(node.material as MeshStandardMaterial))
        : new Group()
    if (!moving.has(node)) result.position.copy(node.position)
    result.quaternion.copy(node.quaternion)
    result.scale.copy(node.scale)
    for (const child of node.children) {
      const childCopy = copy(child)
      if (childCopy) result.add(childCopy)
    }
    return result
  }

  const model = new Group()
  for (const child of product.children) {
    const childCopy = copy(child)
    if (childCopy) model.add(childCopy)
  }
  model.updateMatrixWorld(true)
  return model
}
