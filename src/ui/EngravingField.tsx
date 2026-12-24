import { ENGRAVING_MAX_LENGTH, ENGRAVING_PRICE } from '../config/catalog'
import { formatPrice } from '../config/pricing'
import { useT } from '../i18n/useT'
import { useConfigStore } from '../store/useConfigStore'

export function EngravingField() {
  const engraving = useConfigStore((state) => state.config.engraving)
  const update = useConfigStore((state) => state.update)
  const { t, lang } = useT()

  return (
    <div className="engraving">
      <label className="engraving__label" htmlFor="engraving">
        {t('engraving.label')}
      </label>
      <div className="engraving__field">
        <input
          id="engraving"
          type="text"
          value={engraving}
          maxLength={ENGRAVING_MAX_LENGTH}
          placeholder={t('engraving.placeholder')}
          aria-describedby="engraving-hint"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          onChange={(event) => update({ engraving: event.target.value })}
        />
        <span aria-hidden="true">
          {engraving.length}/{ENGRAVING_MAX_LENGTH}
        </span>
      </div>
      <p className="engraving__hint" id="engraving-hint">
        {t('engraving.hint')} +{formatPrice(ENGRAVING_PRICE, lang)}
      </p>
    </div>
  )
}
