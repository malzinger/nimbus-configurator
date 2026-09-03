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
  width = 2400,
  height = 1500,
): Promise<Blob> {
  const size = gl.getSize(new Vector2())
  const pixelRatio = gl.getPixelRatio()
  const perspective = camera as PerspectiveCamera
  const aspect = perspective.aspect

  try {
    gl.setPixelRatio(1)
    gl.setSize(width, height, false)
    if (perspective.isPerspectiveCamera) {
      perspective.aspect = width / height
      perspective.updateProjectionMatrix()
    }
    gl.render(scene, camera)

    const output = document.createElement('canvas')
    output.width = width
    output.height = height
    const ctx = output.getContext('2d')
    if (!ctx) throw new Error('2D canvas not available')
    const gradient = ctx.createLinearGradient(0, 0, 0, height)
    gradient.addColorStop(0, '#f8f6f2')
    gradient.addColorStop(1, '#e3dfd7')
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
