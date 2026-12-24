import { create } from 'zustand'
import type { Camera, Group, Scene, WebGLRenderer } from 'three'
import type { LayerRefs } from './layers'

interface SceneRefs {
  readonly gl: WebGLRenderer | null
  readonly scene: Scene | null
  readonly camera: Camera | null
  /** Root of the product model; moved around in AR, exported for Quick Look. */
  readonly product: Group | null
  /** Layers of the right ear cup, used to place the captions of the exploded view. */
  readonly layers: LayerRefs | null
}

interface SceneStore extends SceneRefs {
  register: (refs: Partial<SceneRefs>) => void
}

/** Bridges imperative three.js objects to UI code that lives outside the Canvas. */
export const useSceneStore = create<SceneStore>()((set) => ({
  gl: null,
  scene: null,
  camera: null,
  product: null,
  layers: null,
  register: (refs) => set(refs),
}))
