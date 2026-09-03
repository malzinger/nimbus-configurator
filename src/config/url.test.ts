import { describe, expect, it } from 'vitest'
import { DEFAULT_CONFIG, ENGRAVING_MAX_LENGTH, type Config } from './catalog'
import { buildShareUrl, decodeConfig, encodeConfig } from './url'

const CUSTOM: Config = {
  shell: 'midnight',
  finish: 'gloss',
  pad: 'velour',
  padColor: 'cream',
  accent: 'copper',
  engraving: 'Hello World',
}

describe('encodeConfig', () => {
  it('produces an empty query for the default configuration', () => {
    expect(encodeConfig(DEFAULT_CONFIG)).toBe('')
  })

  it('only serialises fields that differ from the default', () => {
    expect(encodeConfig({ ...DEFAULT_CONFIG, accent: 'gold' })).toBe('accent=gold')
  })
})

describe('decodeConfig', () => {
  it('round-trips every field', () => {
    expect(decodeConfig(encodeConfig(CUSTOM))).toEqual(CUSTOM)
  })

  it('accepts a leading question mark', () => {
    expect(decodeConfig('?shell=sand').shell).toBe('sand')
  })

  it('falls back to defaults for unknown values and ignores unknown params', () => {
    const config = decodeConfig('shell=neon&finish=gloss&foo=bar')
    expect(config.shell).toBe(DEFAULT_CONFIG.shell)
    expect(config.finish).toBe('gloss')
  })

  it('sanitises and truncates engravings coming from the URL', () => {
    const config = decodeConfig(`text=${encodeURIComponent('<b>Hello   World!!! far too long')}`)
    expect(config.engraving).toBe('bHello World')
    expect(config.engraving.length).toBeLessThanOrEqual(ENGRAVING_MAX_LENGTH)
  })
})

describe('buildShareUrl', () => {
  const location = { origin: 'https://example.com', pathname: '/' }

  it('returns the bare origin for the default build', () => {
    expect(buildShareUrl(DEFAULT_CONFIG, location)).toBe('https://example.com/')
  })

  it('appends extra flags after the configuration', () => {
    expect(buildShareUrl({ ...DEFAULT_CONFIG, shell: 'sage' }, location, { ar: '1' })).toBe(
      'https://example.com/?shell=sage&ar=1',
    )
  })
})
