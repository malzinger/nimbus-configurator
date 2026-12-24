/**
 * Shadows are only redrawn while parts of the product move. The product sets
 * the flag, the studio light clears it.
 */
export const productMotion = { dirty: true }

export function markMoved(): void {
  productMotion.dirty = true
}

/** True once after every movement. */
export function takeMoved(): boolean {
  const { dirty } = productMotion
  productMotion.dirty = false
  return dirty
}
