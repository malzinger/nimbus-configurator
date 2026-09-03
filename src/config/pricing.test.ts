import { describe, expect, it } from 'vitest'
import { BASE_PRICE, DEFAULT_CONFIG, ENGRAVING_PRICE, type Config } from './catalog'
import { computePrice, formatPrice } from './pricing'

describe('computePrice', () => {
  it('charges only the base price for the default configuration', () => {
    const price = computePrice(DEFAULT_CONFIG)
    expect(price.total).toBe(BASE_PRICE)
    expect(price.lines).toEqual([])
  })

  it('adds every paid option and the engraving surcharge', () => {
    const config: Config = {
      shell: 'burgundy',
      finish: 'anodized',
      pad: 'nappa',
      padColor: 'tan',
      accent: 'gold',
      engraving: 'Fritz',
    }
    const price = computePrice(config)
    expect(price.lines.map((line) => line.id)).toEqual([
      'shell:burgundy',
      'finish:anodized',
      'pad:nappa',
      'accent:gold',
      'engraving',
    ])
    expect(price.total).toBe(BASE_PRICE + 20 + 40 + 60 + 50 + ENGRAVING_PRICE)
  })

  it('does not charge for whitespace-only engravings', () => {
    expect(computePrice({ ...DEFAULT_CONFIG, engraving: '   ' }).total).toBe(BASE_PRICE)
  })

  it('never lists options that are included in the base price', () => {
    const price = computePrice({ ...DEFAULT_CONFIG, shell: 'sage', padColor: 'cream' })
    expect(price.lines).toEqual([])
    expect(price.total).toBe(BASE_PRICE)
  })
})

describe('formatPrice', () => {
  it('formats whole euros per locale', () => {
    expect(formatPrice(299, 'en')).toBe('€299')
    expect(formatPrice(299, 'de').replace(/\u00a0/g, ' ')).toBe('299 €')
  })
})
