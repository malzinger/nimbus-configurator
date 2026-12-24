import type { BufferGeometry } from 'three'
import { BAND, CUP } from '../dimensions'
import { outlinePoint } from './outline'
import { createTube, easedSteps, roundCap, type PathPoint } from './solids'

/** The arch as a path from the right end over the top to the left end. */
function archPath(samples: number, from = 0, to = 1): PathPoint[] {
  return easedSteps(samples, 0.7).map((t) => {
    const angle = -BAND.drop + (from + (to - from) * t) * (Math.PI + BAND.drop * 2)
    return outlinePoint(BAND.rx, BAND.ry, BAND.n, angle)
  })
}

/** 0 at the ends of the band, 1 at the crown, with a flat middle. */
const crown = (t: number) => {
  const s = Math.sin(t * Math.PI)
  return s * s * (3 - 2 * s)
}

const halfWidth = (t: number) => 0.0076 + 0.0074 * crown(t)
const halfThickness = (t: number) => 0.0038 - 0.0009 * crown(t)

export function createBand(): BufferGeometry {
  return createTube(
    archPath(150),
    (t, distance, total) => {
      const cap = roundCap(distance, total, 0.0016)
      return {
        hn: halfThickness(t) * (0.55 + 0.45 * cap),
        hz: halfWidth(t) * (0.86 + 0.14 * cap),
        n: 2.9,
      }
    },
    { segments: 48 },
  )
}

/** Closes the flat underside of the band where the slider disappears. */
export function createBandCap(): BufferGeometry {
  const half = 0.0009
  return createTube(
    easedSteps(9, 0.6).map((t) => ({ x: 0, y: (t - 0.5) * half * 2, nx: 1, ny: 0 })),
    (_t, distance, total) => {
      const cap = roundCap(distance, total, 0.0005)
      return { hn: 0.0031 * cap, hz: 0.0072 * cap, n: 2.9 }
    },
    { segments: 40 },
  )
}

const PAD_FROM = 0.15
const PAD_TO = 0.85
const CHANNELS = 11

/** Padding under the band, sewn into soft channels. */
export function createBandPad(tile: number): BufferGeometry {
  const pad = (t: number) => PAD_FROM + (PAD_TO - PAD_FROM) * t
  return createTube(
    archPath(260, PAD_FROM, PAD_TO),
    (t, distance, total) => {
      const cap = roundCap(distance, total, 0.012)
      const hn = 0.0052 * cap
      return {
        hn,
        hz: (halfWidth(pad(t)) - 0.0013) * (0.55 + 0.45 * cap),
        n: 2.5,
        shift: -halfThickness(pad(t)) - 0.0052 * 0.72 * cap + 0.0006,
      }
    },
    {
      segments: 44,
      tile,
      displace: (t, _distance, angle) => {
        const phase = (t * CHANNELS) % 1
        const distance = Math.min(phase, 1 - phase)
        const edge = t < 0.04 || t > 0.96 ? 0 : 1
        const inward = Math.max(0, -Math.cos(angle) + 0.35)
        return -Math.exp(-((distance / 0.07) ** 2)) * 0.0011 * edge * Math.min(1, inward)
      },
      shade: (t, angle) => {
        const phase = (t * CHANNELS) % 1
        const distance = Math.min(phase, 1 - phase)
        const groove = t < 0.04 || t > 0.96 ? 0 : Math.exp(-((distance / 0.05) ** 2))
        const underShell = Math.max(0, Math.cos(angle) + 0.15)
        return (1 - 0.35 * groove) * (1 - 0.55 * Math.min(1, underShell * 1.6))
      },
    },
  )
}

/** Slider between yoke and band. */
export function createStem(): BufferGeometry {
  const bottom = CUP.b + 0.0036
  const top = -CUP.y + 0.006
  return createTube(
    easedSteps(40, 0.5).map((t) => ({ x: 0, y: bottom + (top - bottom) * t, nx: 1, ny: 0 })),
    (_t, distance) => {
      // Flares into the yoke at the foot.
      const foot = Math.exp(-((distance / 0.0032) ** 2))
      return { hn: 0.00115 + 0.0006 * foot, hz: 0.0037 + 0.0034 * foot, n: 4 }
    },
    { segments: 28 },
  )
}
