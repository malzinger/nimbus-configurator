import type { RefObject } from 'react'
import type { Group } from 'three'

/** How far each layer of the right cup travels along its axis in the exploded view. */
export const LAYERS = {
  plate: 0.076,
  ring: 0.061,
  board: 0.035,
  // The shell stays in the yoke; everything else leaves it to either side.
  shell: 0,
  driver: -0.026,
  baffle: -0.043,
  cloth: -0.054,
  cushion: -0.07,
} as const

export type LayerId = keyof typeof LAYERS
export const LAYER_IDS = Object.keys(LAYERS) as LayerId[]
export type LayerRefs = Readonly<Record<LayerId, RefObject<Group | null>>>

/** 0 = assembled, 1 = fully apart. */
export function spreadLayers(layers: LayerRefs, open: number): void {
  for (const id of LAYER_IDS) {
    const layer = layers[id].current
    if (layer) layer.position.z = LAYERS[id] * open
  }
}
