import { describe, expect, it } from 'vitest'
import { SHOTS, composeShot, shotDistance, type ShotId } from './shots'

const FOV = 24

describe('camera shots', () => {
  it.each(Object.keys(SHOTS) as ShotId[])('%s fits between header and dock on any stage', (id) => {
    for (const [width, height] of [
      [1600, 1000],
      [1000, 625],
      [390, 844],
    ] as const) {
      const shot = composeShot(id, width, height)
      const free = height - 260
      const distance = shotDistance(shot, FOV, width, height, free)
      const pixelsPerMetre = height / (2 * distance * Math.tan((FOV * Math.PI) / 360))
      expect(shot.halfWidth * 2 * pixelsPerMetre).toBeLessThanOrEqual(width)
      expect(shot.halfHeight * 2 * pixelsPerMetre).toBeLessThanOrEqual(free)
    }
  })

  it('looks further along the axis of the open cup on phones', () => {
    expect(composeShot('exploded', 390, 844).azimuth).toBeGreaterThan(SHOTS.exploded.azimuth)
    expect(composeShot('exploded', 1600, 1000)).toBe(SHOTS.exploded)
  })
})
