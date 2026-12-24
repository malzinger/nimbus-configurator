/**
 * Product dimensions in metres. Real-world scale means the AR view shows the
 * headphones at their true size without any extra scaling.
 *
 * Every ear cup is modelled in its own frame: +Z points away from the head,
 * Y is up, X runs front to back. z = 0 is the parting line between the shell
 * and the plate that carries the driver and the cushion.
 */
export const CUP = {
  /** Half width (front to back), half height and squareness of the outline. */
  a: 0.0355,
  b: 0.0428,
  n: 2.35,
  /** Cup origin in the product frame; mirrored for the left side. */
  x: 0.0715,
  y: -0.0602,
  /** Height of the pivot axis and the yoke plane above the parting line. */
  yokeZ: 0.0098,
  /** Resting toe-in, so the pair does not look like two parallel discs. */
  toeIn: 0.06,
} as const

export const PLATE = {
  /** How far the dished face plate sits inside the cup outline. */
  inset: 0.0128,
  rimZ: 0.0218,
  centreZ: 0.0199,
} as const

export const CUSHION = {
  /** Centre line of the ring, measured outward from the cup outline. */
  offset: -0.0079,
  z: -0.0148,
  halfWidth: 0.0089,
  halfHeight: 0.0112,
} as const

export const BAND = {
  rx: 0.0815,
  ry: 0.088,
  n: 2.15,
  /** Angle below horizontal at which the band ends. */
  drop: 0.02,
} as const

/** Lowest point of the model: it rests on the ear cups. */
export const FLOOR_Y = CUP.y - CUP.b - 0.0008
/** Highest point of the headband. */
export const TOP_Y = BAND.ry + 0.0042
/** Vertical centre between headband top and floor, used as the camera target. */
export const PRODUCT_CENTER_Y = (TOP_Y + FLOOR_Y) / 2
