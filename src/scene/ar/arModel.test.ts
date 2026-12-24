import { DataTexture, DoubleSide, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three'
import { describe, expect, it } from 'vitest'
import { LAYER_IDS, spreadLayers, type LayerId, type LayerRefs } from '../layers'
import { flatNormal } from '../textures'
import { createArModel } from './arModel'

function openedProduct() {
  const product = new Group()
  const layers = Object.fromEntries(
    LAYER_IDS.map((id) => {
      const group = new Group()
      const material = new MeshStandardMaterial({ normalMap: flatNormal(), side: DoubleSide })
      group.add(new Mesh(new PlaneGeometry(), material))
      product.add(group)
      return [id, { current: group }]
    }),
  ) as Record<LayerId, { current: Group }> satisfies LayerRefs
  spreadLayers(layers, 1)
  return { product, layers }
}

describe('createArModel', () => {
  it('assembles the ear cup and leaves out the inner parts', () => {
    const { product, layers } = openedProduct()
    const model = createArModel(product, layers)
    expect(model.children).toHaveLength(LAYER_IDS.length - 2)
    expect(model.children.every((child) => child.position.length() === 0)).toBe(true)
    expect(layers.plate.current.position.z).toBeGreaterThan(0)
  })

  it('hands over no raw pixel data and no two-sided materials', () => {
    const { product, layers } = openedProduct()
    createArModel(product, layers).traverse((node) => {
      if (!(node instanceof Mesh)) return
      const material = node.material as MeshStandardMaterial
      expect(material.normalMap).not.toBeInstanceOf(DataTexture)
      expect(material.side).not.toBe(DoubleSide)
    })
  })
})
