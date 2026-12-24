import type { Lang } from '../config/catalog'
import { decodeConfig, encodeConfig } from '../config/url'
import { useConfigStore } from './useConfigStore'

const LANG_KEY = 'nimbus.lang'

/** `?lang=de` lets an embedding page pass on its own language. */
export function detectLang(): Lang {
  const requested = new URLSearchParams(window.location.search).get('lang')
  if (requested === 'de' || requested === 'en') return requested
  try {
    const stored = window.localStorage.getItem(LANG_KEY)
    if (stored === 'de' || stored === 'en') return stored
  } catch {
    // storage unavailable (private mode, blocked cookies); fall through
  }
  return navigator.language.toLowerCase().startsWith('de') ? 'de' : 'en'
}

function persistLang(lang: Lang): void {
  try {
    window.localStorage.setItem(LANG_KEY, lang)
  } catch {
    // ignore
  }
}

/** Applies the link before the first render, so the page opens in its final colours. */
export function hydrateFromUrl(): void {
  useConfigStore.getState().replace(decodeConfig(window.location.search))
  useConfigStore.getState().setLang(detectLang())
}

/**
 * Makes the address bar the source of truth for the configuration:
 * hydrates the store from the query string, mirrors every change back with
 * `replaceState` (no history spam) and re-hydrates on back/forward navigation.
 * Returns a cleanup function.
 */
export function startUrlSync(): () => void {
  const store = useConfigStore
  hydrateFromUrl()

  const unsubscribe = store.subscribe((state, previous) => {
    if (state.lang !== previous.lang) persistLang(state.lang)
    if (state.config === previous.config) return
    const query = encodeConfig(state.config)
    const next = `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`
    window.history.replaceState(window.history.state, '', next)
  })

  const onPopState = () => store.getState().replace(decodeConfig(window.location.search))
  window.addEventListener('popstate', onPopState)

  return () => {
    unsubscribe()
    window.removeEventListener('popstate', onPopState)
  }
}
