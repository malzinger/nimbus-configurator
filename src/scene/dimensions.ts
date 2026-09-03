/**
 * Product dimensions in metres. Real-world scale means the AR view shows the
 * headphones at their true size without any extra scaling.
 */
export const DIM = {
  bandRadius: 0.09,
  bandTube: 0.005,
  /** z-scale of the band tube: a 5 mm tube becomes a ~24 mm wide flat band */
  bandWidth: 2.4,
  padBandRadius: 0.081,
  padBandTube: 0.006,
  padBandWidth: 1.8,
  padBandArc: (2 * Math.PI) / 3,
  cupRadius: 0.042,
  cupDepth: 0.03,
  cupBevel: 0.008,
  cupX: 0.0955,
  cupY: -0.062,
  cushionMajor: 0.031,
  cushionMinor: 0.011,
  hingeRadius: 0.0045,
  hingeLength: 0.014,
  yokeRadius: 0.0035,
  ringRadius: 0.033,
  ringTube: 0.0011,
} as const

/** Lowest point of the model: it rests on the ear cups. */
export const FLOOR_Y = DIM.cupY - DIM.cupRadius
/** Vertical centre between headband top and floor, used as the camera target. */
export const PRODUCT_CENTER_Y = (DIM.bandRadius + DIM.bandTube + FLOOR_Y) / 2
