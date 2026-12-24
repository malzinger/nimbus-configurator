import { useEffect, useRef } from 'react'
import { useT } from '../i18n/useT'
import { AR_OVERLAY_ID } from '../scene/ar/ARBridge'
import { useArStore } from '../scene/ar/arStore'

/** DOM overlay shown on top of the camera feed during a WebXR session. */
export function ArOverlay() {
  const session = useArStore((state) => state.session)
  const placed = useArStore((state) => state.placed)
  const { t } = useT()
  const actions = useRef<HTMLDivElement>(null)

  // Taps on the overlay buttons must not double as "place" gestures.
  useEffect(() => {
    const element = actions.current
    if (!element) return
    const swallow = (event: Event) => event.preventDefault()
    element.addEventListener('beforexrselect', swallow)
    return () => element.removeEventListener('beforexrselect', swallow)
  }, [])

  return (
    <div id={AR_OVERLAY_ID} className="ar-overlay" hidden={!session}>
      <p className="ar-overlay__hint">{placed ? t('ar.placed') : t('ar.tap')}</p>
      <div ref={actions} className="ar-overlay__actions">
        {placed && (
          <button
            type="button"
            className="button button--quiet"
            onClick={() => useArStore.getState().setPlaced(false)}
          >
            {t('ar.move')}
          </button>
        )}
        <button type="button" className="button button--solid" onClick={() => void session?.end()}>
          {t('ar.exit')}
        </button>
      </div>
    </div>
  )
}
