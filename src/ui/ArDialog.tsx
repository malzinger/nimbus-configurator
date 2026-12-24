import { useEffect, useMemo, useRef, useState } from 'react'
import { toDataURL } from 'qrcode'
import { buildShareUrl } from '../config/url'
import { useT } from '../i18n/useT'
import { useArStore } from '../scene/ar/arStore'
import { detectArCapability, type ArCapability } from '../scene/ar/capability'
import { exportUsdz, openQuickLook } from '../scene/ar/quickLook'
import { useSceneStore } from '../scene/sceneStore'
import { useConfigStore } from '../store/useConfigStore'
import { useUiStore } from '../store/useUiStore'

/**
 * Entry point for AR. Desktop shows a QR code to the current configuration,
 * Android starts a WebXR session, iOS exports USDZ and opens Quick Look.
 */
export function ArDialog() {
  const open = useUiStore((state) => state.arDialogOpen)
  const close = useUiStore((state) => state.closeAr)
  const config = useConfigStore((state) => state.config)
  const error = useArStore((state) => state.error)
  const { t } = useT()
  const ref = useRef<HTMLDialogElement>(null)
  const [capability, setCapability] = useState<ArCapability | null>(null)
  const [qr, setQr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  // Escape and backdrop dismissals close the native dialog first; keep the store in sync.
  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.addEventListener('close', close)
    return () => dialog.removeEventListener('close', close)
  }, [close])

  useEffect(() => {
    if (!open) return
    let live = true
    void detectArCapability().then((result) => {
      if (live) setCapability(result)
    })
    return () => {
      live = false
    }
  }, [open])

  const shareUrl = useMemo(() => buildShareUrl(config, window.location, { ar: '1' }), [config])

  useEffect(() => {
    if (!open || capability !== 'none') return
    let live = true
    void toDataURL(shareUrl, {
      margin: 1,
      width: 240,
      color: { dark: '#12151a', light: '#ffffff' },
    }).then((dataUrl) => {
      if (live) setQr(dataUrl)
    })
    return () => {
      live = false
    }
  }, [open, capability, shareUrl])

  const start = async () => {
    if (capability === 'webxr') {
      useArStore.getState().request()
      close()
      return
    }
    if (capability === 'quicklook') {
      const { product, layers } = useSceneStore.getState()
      if (!product) return
      setBusy(true)
      try {
        openQuickLook(await exportUsdz(product, layers))
      } catch (err) {
        useArStore.getState().setError(err instanceof Error ? err.message : String(err))
      } finally {
        setBusy(false)
      }
    }
  }

  const supported = capability === 'webxr' || capability === 'quicklook'

  return (
    <dialog ref={ref} className="dialog" aria-labelledby="ar-title">
      <button
        type="button"
        className="dialog__close"
        onClick={close}
        aria-label={t('action.close')}
      >
        ×
      </button>
      <h2 id="ar-title">{t('ar.title')}</h2>
      {capability === null && <p>{t('ar.checking')}</p>}
      {capability === 'none' && (
        <>
          <p>{t('ar.scan')}</p>
          {qr && (
            <img className="dialog__qr" src={qr} alt={t('ar.qrAlt')} width={240} height={240} />
          )}
          <p className="dialog__meta">{t('ar.support')}</p>
          <code className="dialog__url">{shareUrl}</code>
        </>
      )}
      {supported && (
        <>
          <p>{t('ar.ready')}</p>
          <button
            type="button"
            className="button button--solid"
            onClick={() => void start()}
            disabled={busy}
          >
            {busy ? t('ar.preparing') : t('ar.start')}
          </button>
        </>
      )}
      {error && (
        <p className="dialog__error" role="alert">
          {error}
        </p>
      )}
    </dialog>
  )
}
