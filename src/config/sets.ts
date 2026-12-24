import type { ShellColorId } from './catalog'

/**
 * The studio set. Every shell colour is photographed on paper of its own hue,
 * so the whole page changes with the product.
 */
export interface StudioSet {
  /** Lit wall behind the product. */
  readonly light: string
  /** Body of the paper roll. */
  readonly paper: string
  /** Falloff towards the edges and the front of the floor. */
  readonly shade: string
  /** Text and solid buttons; reads on all three tones. */
  readonly ink: string
}

export const STUDIO_SETS: Record<ShellColorId, StudioSet> = {
  graphite: { light: '#ced3d9', paper: '#aeb4bc', shade: '#959ca5', ink: '#12151a' },
  silver: { light: '#eef1f5', paper: '#d3d9e1', shade: '#b9c1cc', ink: '#171c25' },
  midnight: { light: '#b7c5e6', paper: '#91a3cf', shade: '#7a8dbd', ink: '#0a1330' },
  sage: { light: '#d3dfc7', paper: '#b3c4a4', shade: '#98ab87', ink: '#17230f' },
  sand: { light: '#f3e6c6', paper: '#e0cd9f', shade: '#cbb581', ink: '#2b200a' },
  burgundy: { light: '#ecbcc6', paper: '#d5939f', shade: '#bf7886', ink: '#2c0812' },
}
