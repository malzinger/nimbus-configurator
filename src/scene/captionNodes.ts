import type { LayerId } from './layers'

/** DOM nodes of the captions; the scene positions them every frame without re-rendering React. */
export const captionNodes = new Map<LayerId, HTMLElement>()
