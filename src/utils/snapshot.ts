import type { StudioSet } from '../config/sets'
import { Vector2, type Camera, type PerspectiveCamera, type Scene, type WebGLRenderer } from 'three'

export interface SnapshotTarget {
  gl: WebGLRenderer
  scene: Scene
  camera: Camera
}

/**
 * Renders the current view at print resolution, composited on the studio
 * gradient, without touching what the user sees on screen.
 */
export async function renderSnapshot(
  { gl, scene, camera }: SnapshotTarget,
  studioSet: StudioSet,
  width = 2400,
  height = 1500,
): Promise<Blob> {
  const size = gl.getSize(new Vector2())
  const pixelRatio = gl.getPixelRatio()
  const perspective = camera as PerspectiveCamera
  const aspect = perspective.aspect
  const view = perspective.view ? { ...perspective.view } : null

  try {
    gl.setPixelRatio(1)
    gl.setSize(width, height, false)
    if (perspective.isPerspectiveCamera) {
      // The file has no dock, so the product moves back to the centre.
      perspective.clearViewOffset()
      perspective.aspect = width / height
      perspective.updateProjectionMatrix()
    }
    gl.render(scene, camera)

    const output = document.createElement('canvas')
    output.width = width
    output.height = height
    const ctx = output.getContext('2d')
    if (!ctx) throw new Error('2D canvas not available')
    // Same light as the stage background in base.css.
    const gradient = ctx.createRadialGradient(
      width / 2,
      height * 0.36,
      0,
      width / 2,
      height * 0.36,
      width * 0.72,
    )
    gradient.addColorStop(0, studioSet.light)
    gradient.addColorStop(0.55, studioSet.paper)
    gradient.addColorStop(1, studioSet.shade)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(gl.domElement, 0, 0, width, height)

    return await new Promise<Blob>((resolve, reject) =>
      output.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('Could not encode PNG'))),
        'image/png',
      ),
    )
  } finally {
    gl.setPixelRatio(pixelRatio)
    gl.setSize(size.x, size.y, false)
    if (perspective.isPerspectiveCamera) {
      perspective.aspect = aspect
      if (view?.enabled) {
        perspective.setViewOffset(
          view.fullWidth,
          view.fullHeight,
          view.offsetX,
          view.offsetY,
          view.width,
          view.height,
        )
      }
      perspective.updateProjectionMatrix()
    }
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
