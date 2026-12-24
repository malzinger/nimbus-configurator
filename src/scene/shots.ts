import type { SectionId } from '../store/useUiStore'
import { CUP, PRODUCT_CENTER_Y } from './dimensions'

export type ShotId = SectionId | 'exploded'

export interface Shot {
  /** Camera direction in degrees: 0 = straight ahead, positive = towards the right cup. */
  readonly azimuth: number
  /** Height above the horizon in degrees. */
  readonly elevation: number
  readonly target: readonly [number, number, number]
  /** Half extents in metres that have to stay visible. */
  readonly halfWidth: number
  readonly halfHeight: number
  /** Swivel of the right and left cup in the yoke, in degrees. */
  readonly swivel: readonly [right: number, left: number]
  /** Changes for stages that are taller than wide. */
  readonly portrait?: Partial<Omit<Shot, 'portrait'>>
}

const REST: Shot['swivel'] = [-4, 4]

/** One view per option group: the camera goes where the choice is visible. */
export const SHOTS: Record<ShotId, Shot> = {
  shell: {
    azimuth: 33,
    elevation: 11,
    target: [0, PRODUCT_CENTER_Y, 0],
    halfWidth: 0.12,
    halfHeight: 0.104,
    swivel: REST,
  },
  finish: {
    azimuth: 52,
    elevation: 13,
    target: [0.07, -0.032, 0],
    halfWidth: 0.082,
    halfHeight: 0.074,
    swivel: [-10, 4],
  },
  pad: {
    azimuth: 6,
    elevation: 7,
    target: [0, -0.05, 0.012],
    halfWidth: 0.142,
    halfHeight: 0.066,
    swivel: [66, -58],
  },
  accent: {
    azimuth: 60,
    elevation: 17,
    target: [0.08, -0.03, 0],
    halfWidth: 0.07,
    halfHeight: 0.066,
    swivel: [-12, 4],
  },
  engraving: {
    azimuth: 34,
    elevation: 6,
    target: [0.084, -0.054, 0.012],
    halfWidth: 0.064,
    halfHeight: 0.056,
    swivel: [-52, 4],
  },
  exploded: {
    azimuth: 34,
    elevation: 12,
    target: [CUP.x + 0.017, CUP.y + 0.004, 0],
    halfWidth: 0.1,
    halfHeight: 0.079,
    swivel: [0, 4],
    // Looking further along the axis makes the row of parts narrower.
    portrait: { azimuth: 50, elevation: 16, halfWidth: 0.094 },
  },
}

/** The shot for a stage of the given size. */
export function composeShot(id: ShotId, width: number, height: number): Shot {
  const shot = SHOTS[id]
  return width < height && shot.portrait ? { ...shot, ...shot.portrait } : shot
}

/**
 * Distance at which the shot's extents fit into the free part of the stage,
 * i.e. between header and dock.
 */
export function shotDistance(
  shot: Shot,
  fovDegrees: number,
  width: number,
  height: number,
  freeHeight: number,
): number {
  const tan = Math.tan((fovDegrees * Math.PI) / 360)
  const vertical = shot.halfHeight / (tan * Math.max(0.2, freeHeight / height))
  const horizontal = shot.halfWidth / (tan * (width / height))
  return Math.max(vertical, horizontal) + 0.04
}
