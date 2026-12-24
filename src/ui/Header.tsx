import { useEffect, useRef } from 'react'
import type { Lang } from '../config/catalog'
import { SOURCE_URL } from '../config/site'
import { buildShareUrl } from '../config/url'
import { useT } from '../i18n/useT'
import { useSceneStore } from '../scene/sceneStore'
import { useConfigStore } from '../store/useConfigStore'
import { useUiStore } from '../store/useUiStore'
import { STUDIO_SETS } from '../config/sets'
import { downloadBlob, renderSnapshot } from '../utils/snapshot'
import { ArIcon, ImageIcon, LinkIcon } from './icons'

const LANGS: readonly Lang[] = ['en', 'de']

export function Header() {
  const { t, lang } = useT()
  const setLang = useConfigStore((state) => state.setLang)
  const config = useConfigStore((state) => state.config)
  const showToast = useUiStore((state) => state.showToast)
  const openAr = useUiStore((state) => state.openAr)
  const setInsets = useUiStore((state) => state.setInsets)
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    if (ref.current) setInsets({ top: ref.current.offsetHeight })
  }, [setInsets])

  const share = async () => {
    const url = buildShareUrl(config, window.location)
    try {
      if (typeof navigator.share === 'function' && /Mobi|Android/i.test(navigator.userAgent)) {
        await navigator.share({ title: 'Nimbus One', url })
        return
      }
      await navigator.clipboard.writeText(url)
      showToast(t('action.copied'))
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      showToast(url)
    }
  }

  const save = async () => {
    const { gl, scene, camera } = useSceneStore.getState()
    if (!gl || !scene || !camera) return
    try {
      const blob = await renderSnapshot({ gl, scene, camera }, STUDIO_SETS[config.shell])
      downloadBlob(blob, `nimbus-one-${config.shell}-${config.finish}-${config.padColor}.png`)
      showToast(t('action.saved'))
    } catch (error) {
      showToast(error instanceof Error ? error.message : String(error))
    }
  }

  return (
    <header className="header" ref={ref}>
      <h1 className="wordmark">Nimbus One</h1>
      <div className="header__tools">
        <button type="button" className="tool" onClick={() => void share()}>
          <LinkIcon />
          <span>{t('action.share')}</span>
        </button>
        <button type="button" className="tool" onClick={() => void save()}>
          <ImageIcon />
          <span>{t('action.download')}</span>
        </button>
        <button type="button" className="tool" onClick={openAr}>
          <ArIcon />
          <span>{t('action.ar')}</span>
        </button>
        <a className="tool tool--text" href={SOURCE_URL} target="_blank" rel="noreferrer">
          {t('nav.source')}
        </a>
        <div className="lang" role="group" aria-label={t('lang.label')}>
          {LANGS.map((code) => (
            <button
              key={code}
              type="button"
              aria-pressed={lang === code}
              onClick={() => setLang(code)}
            >
              {code.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}
