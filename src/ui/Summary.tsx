import { useMemo } from 'react'
import { computePrice, formatPrice } from '../config/pricing'
import { useT } from '../i18n/useT'
import { useConfigStore } from '../store/useConfigStore'

export function Summary() {
  const config = useConfigStore((state) => state.config)
  const { t, l, lang } = useT()
  const price = useMemo(() => computePrice(config), [config])

  return (
    <section className="summary" aria-live="polite">
      <div className="summary__row">
        <span>{t('summary.base')}</span>
        <span>{formatPrice(price.base, lang)}</span>
      </div>
      {price.lines.map((line) => (
        <div key={line.id} className="summary__row">
          <span>{l(line.label)}</span>
          <span>+{formatPrice(line.amount, lang)}</span>
        </div>
      ))}
      <div className="summary__total">
        <span>{t('summary.total')}</span>
        <strong data-testid="total">{formatPrice(price.total, lang)}</strong>
      </div>
      <p className="summary__note">{t('summary.note')}</p>
    </section>
  )
}
