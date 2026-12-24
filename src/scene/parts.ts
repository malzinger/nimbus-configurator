import { BufferAttribute, type BufferGeometry } from 'three'
import { CUP } from './dimensions'
import { createBand, createBandCap, createBandPad, createStem } from './shape/band'
import {
  createBaffle,
  createCloth,
  createCupOutline,
  createCushion,
  createGap,
  createPivot,
  createPlate,
  createPlateLabel,
  createRing,
  createScrew,
  createShell,
  createStitches,
  createWallPatch,
  createWheel,
  createYoke,
} from './shape/cup'
import {
  createBasket,
  createBattery,
  createBoard,
  createChips,
  createDiaphragm,
  createMagnet,
  createPads,
  createVoiceCoil,
} from './shape/internals'
import { outlinePoint } from './shape/outline'
import { wallOffset } from './shape/cup'

const GRAIN_TILE = 0.02

/** Where the volume wheel breaks through the wall: low at the back. */
const WHEEL_ANGLE = -0.62
const WHEEL_Z = 0.0092
const WHEEL_RADIUS = 0.0076

function wheelPosition(): readonly [number, number, number] {
  const point = outlinePoint(CUP.a, CUP.b, CUP.n, WHEEL_ANGLE)
  const inset = wallOffset(WHEEL_Z) - WHEEL_RADIUS + 0.0021
  return [point.x + point.nx * inset, point.y + point.ny * inset, WHEEL_Z]
}

/** All product geometry, built once. */
export function createParts() {
  const outline = createCupOutline()
  const geometries = {
    shell: createShell(outline),
    ring: createRing(outline),
    plate: createPlate(outline),
    gap: createGap(outline),
    baffle: createBaffle(outline),
    cushion: createCushion(outline, GRAIN_TILE),
    stitches: createStitches(outline),
    cloth: createCloth(outline),
    yoke: createYoke(),
    pivot: createPivot(),
    screw: createScrew(),
    stem: createStem(),
    band: createBand(),
    bandCap: createBandCap(),
    bandPad: createBandPad(GRAIN_TILE),
    wheel: createWheel(WHEEL_RADIUS),
    wheelSlot: createWallPatch(WHEEL_ANGLE, WHEEL_Z, 0.0062, 0.0031, { n: 5 }),
    button: createWallPatch(-1.02, 0.0074, 0.0044, 0.0013, { n: 3, lift: 0.00022 }),
    buttonGap: createWallPatch(-1.02, 0.0074, 0.0048, 0.0017, { n: 3, lift: 0.00009 }),
    portRim: createWallPatch(-Math.PI / 2, 0.0074, 0.0051, 0.0021, { n: 3, lift: 0.00008 }),
    port: createWallPatch(-Math.PI / 2, 0.0074, 0.0045, 0.0015, { n: 3, lift: 0.00014 }),
    led: createWallPatch(-Math.PI / 2 + 0.24, 0.0074, 0.0005, 0.0005, { lift: 0.0001 }),
    microphone: createWallPatch(-2.42, 0.0078, 0.0036, 0.0008, { n: 3 }),
    brandLabel: createPlateLabel(0.026, 0.0065),
    engravingLabel: createPlateLabel(0.04, 0.01),
    basket: createBasket(),
    diaphragm: createDiaphragm(),
    coil: createVoiceCoil(),
    magnet: createMagnet(),
    board: createBoard(),
    chips: createChips(),
    pads: createPads(),
    battery: createBattery(),
  } satisfies Record<string, BufferGeometry>

  // The materials multiply with baked occlusion, so every part needs the attribute.
  for (const geometry of Object.values<BufferGeometry>(geometries)) {
    if (geometry.hasAttribute('color')) continue
    const { count } = geometry.getAttribute('position')
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(count * 3).fill(1), 3))
  }

  return {
    ...geometries,
    wheelAt: wheelPosition(),
    dispose: () => Object.values(geometries).forEach((geometry) => geometry.dispose()),
  }
}

export type Parts = ReturnType<typeof createParts>
