import { describe, expect, it } from 'vitest'
import { relativeLuminance } from '../utils/color'
import { SHELL_COLORS } from './catalog'
import { STUDIO_SETS } from './sets'

const contrast = (a: string, b: string) => {
  const [dark, light] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => x - y)
  return (light! + 0.05) / (dark! + 0.05)
}

describe('studio sets', () => {
  it.each(SHELL_COLORS.map((option) => option.id))('%s keeps text readable everywhere', (id) => {
    const { light, paper, shade, ink } = STUDIO_SETS[id]
    for (const tone of [light, paper, shade]) {
      // Secondary text is mixed with 14% paper, so ink needs headroom above 4.5.
      expect(contrast(ink, tone)).toBeGreaterThan(5.4)
    }
  })

  it('gets darker from the lit wall to the edges', () => {
    for (const { light, paper, shade } of Object.values(STUDIO_SETS)) {
      expect(relativeLuminance(light)).toBeGreaterThan(relativeLuminance(paper))
      expect(relativeLuminance(paper)).toBeGreaterThan(relativeLuminance(shade))
    }
  })
})
