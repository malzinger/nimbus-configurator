import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Vector3, type Camera } from 'three'
import { useUiStore } from '../store/useUiStore'
import { captionNodes } from './captionNodes'
import { CUP, CUSHION } from './dimensions'
import { LAYER_IDS, type LayerId, type LayerRefs } from './layers'
import { useSceneStore } from './sceneStore'

/** Where the leader line touches each layer: rim height and depth in the cup frame. */
const ANCHORS: Record<LayerId, readonly [rim: number, z: number]> = {
  plate: [CUP.b - 0.0132, 0.0218],
  ring: [CUP.b - 0.0112, 0.022],
  shell: [CUP.b - 0.001, 0.0095],
  board: [0.0285, 0.0068],
  driver: [0.0205, 0.002],
  baffle: [CUP.b - 0.0004, -0.0027],
  cloth: [CUP.b - 0.0155, -0.0074],
  cushion: [CUP.b - 0.002, CUSHION.z],
}
const RAISED: readonly LayerId[] = ['cloth', 'driver', 'board', 'plate']
/** Captions left of the shell end at their line, the others start there. */
const LEFT: readonly LayerId[] = ['cushion', 'cloth', 'baffle', 'driver']
const point = new Vector3()

interface Anchor {
  x: number
  y: number
  /** Highest and lowest point of the layer on screen. */
  top: number
  bottom: number
}

function project(
  layers: LayerRefs,
  camera: Camera,
  width: number,
  height: number,
): Partial<Record<LayerId, Anchor>> {
  const anchors: Partial<Record<LayerId, Anchor>> = {}
  for (const id of LAYER_IDS) {
    const layer = layers[id].current
    if (!layer) continue
    const [rim, z] = ANCHORS[id]
    const at = (y: number) => {
      layer.localToWorld(point.set(0, y, z)).project(camera)
      return { x: (point.x * 0.5 + 0.5) * width, y: (-point.y * 0.5 + 0.5) * height }
    }
    const high = at(rim)
    const low = at(-rim)
    anchors[id] = { ...(RAISED.includes(id) ? high : low), top: high.y, bottom: low.y }
  }
  return anchors
}

const widths = new Map<string, number>()

/** Text width in pixels, measured once per wording. */
function textWidth(node: HTMLElement): number {
  const text = node.textContent ?? ''
  let width = widths.get(text)
  if (width === undefined) {
    width = (node.firstElementChild as HTMLElement | null)?.offsetWidth ?? 0
    if (width > 0) widths.set(text, width)
  }
  return width
}

const xOf = (ids: readonly LayerId[], anchors: Partial<Record<LayerId, Anchor>>): number[] =>
  ids.flatMap((id) => anchors[id]?.x ?? [])

/** All captions of one side share two lines, clear of the parts themselves. */
function place(
  anchors: Partial<Record<LayerId, Anchor>>,
  stageWidth: number,
  opacity: number,
): void {
  const all = Object.values(anchors)
  const top = Math.min(...all.map((anchor) => anchor.top)) - 30
  const bottom = Math.max(...all.map((anchor) => anchor.bottom)) + 30
  const rows = { above: 0, below: 0 }
  const lines = {
    above: xOf(RAISED, anchors),
    below: xOf(
      LAYER_IDS.filter((id) => !RAISED.includes(id)),
      anchors,
    ),
  }
  for (const id of LAYER_IDS) {
    const node = captionNodes.get(id)
    const anchor = anchors[id]
    if (!node || !anchor) continue
    const side = RAISED.includes(id) ? 'above' : 'below'
    const stagger = (rows[side]++ % 2) * 24
    const leader = side === 'above' ? anchor.y - top + stagger : bottom - anchor.y + stagger
    node.style.transform = `translate(${anchor.x.toFixed(1)}px, ${anchor.y.toFixed(1)}px)`
    node.style.setProperty('--leader', `${Math.max(12, leader).toFixed(1)}px`)
    node.dataset.side = side
    const reach = textWidth(node) + 14
    // On narrow stages the shorter line would run its text into the longer one.
    const crosses = lines[side].some((x) => x < anchor.x && x > anchor.x - reach)
    const endsAtLine = LEFT.includes(id)
      ? anchor.x > reach && !(stagger === 0 && crosses)
      : anchor.x + reach > stageWidth
    node.dataset.align = endsAtLine ? 'end' : 'start'
    node.style.opacity = opacity.toFixed(2)
  }
}

/** Projects the layers of the open ear cup to the screen and moves the captions there. */
export function Captions() {
  const progress = useRef(0)
  useFrame(({ camera, size }, delta) => {
    const { exploded } = useUiStore.getState()
    const { layers } = useSceneStore.getState()
    const previous = progress.current
    progress.current = Math.min(1, Math.max(0, previous + (exploded ? delta * 0.9 : -delta * 6)))
    if (!layers || (previous === 0 && progress.current === 0)) return
    // The words arrive after the parts have mostly travelled.
    place(
      project(layers, camera, size.width, size.height),
      size.width,
      Math.max(0, progress.current * 2.4 - 1.4),
    )
  })
  return null
}
