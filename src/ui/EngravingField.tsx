import { ENGRAVING_MAX_LENGTH, ENGRAVING_PRICE } from '../config/catalog'
import { formatPrice } from '../config/pricing'
import { useT } from '../i18n/useT'
import { useConfigStore } from '../store/useConfigStore'

export function EngravingField() {
  const engraving = useConfigStore((state) => state.config.engraving)
  const update = useConfigStore((state) => state.update)
  const { t, lang } = useT()
  const active = engraving.trim().length > 0

  return (
    <section className="group">
      <header className="group__head">
        <h2 className="group__title">
          <label htmlFor="engraving">{t('section.engraving')}</label>
        </h2>
        <span className="group__value">
          {active ? `+${formatPrice(ENGRAVING_PRICE, lang)}` : t('summary.optional')}
        </span>
      </header>
      <div className="field">
        <input
          id="engraving"
          className="field__input"
          type="text"
          value={engraving}
          maxLength={ENGRAVING_MAX_LENGTH}
          placeholder={t('engraving.placeholder')}
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => update({ engraving: event.target.value })}
        />
        <span className="field__count" aria-hidden="true">
          {engraving.length}/{ENGRAVING_MAX_LENGTH}
        </span>
      </div>
      <p className="group__hint">{t('engraving.hint')}</p>
    </section>
  )
}
