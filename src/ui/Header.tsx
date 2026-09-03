import type { Lang } from '../config/catalog'
import { SOURCE_URL } from '../config/site'
import { useT } from '../i18n/useT'
import { useConfigStore } from '../store/useConfigStore'

const LANGS: readonly Lang[] = ['en', 'de']

export function Header() {
  const { t, lang } = useT()
  const setLang = useConfigStore((state) => state.setLang)
  return (
    <header className="header">
      <div className="brand">
        <span className="brand__mark" aria-hidden="true">
          N
        </span>
        <div>
          <strong className="brand__name">Nimbus One</strong>
          <span className="brand__sub">{t('app.subtitle')}</span>
        </div>
      </div>
      <nav className="header__nav" aria-label="Site">
        <div className="lang" role="group" aria-label={t('lang.label')}>
          {LANGS.map((code) => (
            <button
              key={code}
              type="button"
              className={`lang__btn${lang === code ? ' is-active' : ''}`}
              aria-pressed={lang === code}
              onClick={() => setLang(code)}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
        <a className="header__link" href={SOURCE_URL} target="_blank" rel="noreferrer">
          {t('nav.source')} ↗
        </a>
      </nav>
    </header>
  )
}
