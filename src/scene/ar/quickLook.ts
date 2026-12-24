import type { Object3D } from 'three'
import type { LayerRefs } from '../layers'
import { createArModel } from './arModel'

const PIXEL = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'

/** Exports the product as USDZ for iOS AR Quick Look. Loaded lazily; only iOS pays for it. */
export async function exportUsdz(product: Object3D, layers: LayerRefs | null): Promise<Blob> {
  const { USDZExporter } = await import('three/examples/jsm/exporters/USDZExporter.js')
  const exporter = new USDZExporter()
  const data = await exporter.parseAsync(createArModel(product, layers))
  return new Blob([new Uint8Array(data)], { type: 'model/vnd.usdz+zip' })
}

/** Safari opens Quick Look when an anchor with rel="ar" (and an img child) is activated. */
export function openQuickLook(blob: Blob): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.rel = 'ar'
  link.href = url
  const img = document.createElement('img')
  img.src = PIXEL
  img.alt = ''
  link.appendChild(img)
  document.body.appendChild(link)
  link.click()
  window.setTimeout(() => {
    link.remove()
    URL.revokeObjectURL(url)
  }, 60_000)
}
