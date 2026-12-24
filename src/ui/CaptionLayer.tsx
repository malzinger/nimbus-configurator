import { useCallback } from 'react'
import type { StringKey } from '../i18n/strings'
import { useT } from '../i18n/useT'
import { captionNodes } from '../scene/captionNodes'
import type { LayerId } from '../scene/layers'
import { useUiStore } from '../store/useUiStore'

const CAPTIONS: readonly (readonly [LayerId, StringKey])[] = [
  ['plate', 'layer.plate'],
  ['ring', 'layer.ring'],
  ['shell', 'layer.shell'],
  ['board', 'layer.board'],
  ['driver', 'layer.driver'],
  ['baffle', 'layer.baffle'],
  ['cloth', 'layer.cloth'],
  ['cushion', 'layer.cushion'],
]

function Caption({ id, label }: { id: LayerId; label: string }) {
  const ref = useCallback(
    (node: HTMLElement | null) => {
      if (node) captionNodes.set(id, node)
      else captionNodes.delete(id)
    },
    [id],
  )
  return (
    <li ref={ref} className="caption">
      <span>{label}</span>
    </li>
  )
}

/** Names of the parts in the exploded view. */
export function CaptionLayer() {
  const exploded = useUiStore((state) => state.exploded)
  const { t } = useT()
  return (
    <ul className="captions" aria-hidden={!exploded} aria-label={t('explode.label')}>
      {CAPTIONS.map(([id, key]) => (
        <Caption key={id} id={id} label={t(key)} />
      ))}
    </ul>
  )
}
