export type ArCapability = 'webxr' | 'quicklook' | 'none'

export function isIOS(): boolean {
  const ua = navigator.userAgent
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

/** Safari exposes AR Quick Look through `<a rel="ar">`; feature-detect it. */
export function supportsQuickLook(): boolean {
  const anchor = document.createElement('a')
  return typeof anchor.relList?.supports === 'function' && anchor.relList.supports('ar')
}

export async function detectArCapability(): Promise<ArCapability> {
  if (isIOS() && supportsQuickLook()) return 'quicklook'
  try {
    if (navigator.xr && (await navigator.xr.isSessionSupported('immersive-ar'))) return 'webxr'
  } catch {
    // isSessionSupported can throw on insecure contexts
  }
  return 'none'
}
