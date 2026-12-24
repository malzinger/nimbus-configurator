// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest'
import { detectLang, hydrateFromUrl, startUrlSync } from './urlSync'
import { useConfigStore } from './useConfigStore'

describe('address bar', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.history.replaceState(null, '', '/')
  })

  it('lets an embedding page choose the language', () => {
    window.localStorage.setItem('nimbus.lang', 'en')
    window.history.replaceState(null, '', '/?lang=de')
    expect(detectLang()).toBe('de')
    window.history.replaceState(null, '', '/?lang=fr')
    expect(detectLang()).toBe('en')
  })

  it('restores a shared build and mirrors changes back', () => {
    window.history.replaceState(null, '', '/?shell=midnight&accent=gold')
    hydrateFromUrl()
    expect(useConfigStore.getState().config.shell).toBe('midnight')
    const stop = startUrlSync()
    useConfigStore.getState().update({ shell: 'sage' })
    expect(new URLSearchParams(window.location.search).get('shell')).toBe('sage')
    expect(new URLSearchParams(window.location.search).get('accent')).toBe('gold')
    stop()
  })
})
