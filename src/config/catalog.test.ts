import { describe, expect, it } from 'vitest'
import {
  ACCENTS,
  DEFAULT_CONFIG,
  FINISHES,
  PAD_COLORS,
  PAD_MATERIALS,
  SHELL_COLORS,
} from './catalog'
import { computePrice } from './pricing'

const LISTS = { SHELL_COLORS, FINISHES, PAD_MATERIALS, PAD_COLORS, ACCENTS }

describe('catalogue integrity', () => {
  for (const [name, list] of Object.entries(LISTS)) {
    it(`${name} has unique ids, both translations and non-negative prices`, () => {
      const ids = list.map((option) => option.id)
      expect(new Set(ids).size).toBe(ids.length)
      for (const option of list) {
        expect(option.label.en).toBeTruthy()
        expect(option.label.de).toBeTruthy()
        expect(option.price).toBeGreaterThanOrEqual(0)
      }
    })
  }

  it('colour options use six-digit hex values', () => {
    for (const option of [...SHELL_COLORS, ...PAD_COLORS, ...ACCENTS]) {
      expect(option.hex).toMatch(/^#[0-9a-f]{6}$/i)
    }
  })

  it('has at least one free option per part so the base price is reachable', () => {
    for (const list of Object.values(LISTS)) {
      expect(list.some((option) => option.price === 0)).toBe(true)
    }
  })

  it('default configuration references existing options', () => {
    expect(() => computePrice(DEFAULT_CONFIG)).not.toThrow()
  })
})
