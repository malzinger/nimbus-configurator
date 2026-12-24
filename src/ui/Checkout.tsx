import { useEffect, useMemo, useRef, useState } from 'react'
import { computePrice, formatPrice } from '../config/pricing'
import { useT } from '../i18n/useT'
import { useConfigStore } from '../store/useConfigStore'
import { useUiStore } from '../store/useUiStore'
import { RollingPrice } from './RollingPrice'
import { Summary } from './Summary'

/** Total and the way into the shop. The total opens the breakdown. */
export function Checkout() {
  const config = useConfigStore((state) => state.config)
  const showToast = useUiStore((state) => state.showToast)
  const { t, lang } = useT()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const total = useMemo(() => computePrice(config).total, [config])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="checkout" ref={root}>
      {open && (
        <div className="checkout__details" id="price-details">
          <Summary />
        </div>
      )}
      <button
        type="button"
        className="checkout__total"
        aria-expanded={open}
        aria-controls={open ? 'price-details' : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        <RollingPrice value={formatPrice(total, lang)} />
        <span className="checkout__more">{t(open ? 'summary.hide' : 'summary.show')}</span>
      </button>
      <button
        type="button"
        className="button button--solid"
        onClick={() => showToast(t('cart.demo'))}
      >
        {t('action.addToCart')}
      </button>
    </div>
  )
}
