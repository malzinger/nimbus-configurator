import { useCallback } from 'react'
import type { Lang, Localized } from '../config/catalog'
import { useConfigStore } from '../store/useConfigStore'
import { STRINGS, type StringKey } from './strings'

export function translate(key: StringKey, lang: Lang): string {
  return STRINGS[key][lang]
}

/** Returns `t` for UI strings and `l` for localised catalogue labels. */
export function useT() {
  const lang = useConfigStore((state) => state.lang)
  const t = useCallback((key: StringKey) => STRINGS[key][lang], [lang])
  const l = useCallback((localized: Localized) => localized[lang], [lang])
  return { t, l, lang }
}
