import { useEffect, useRef, type CSSProperties } from 'react'
import type { CatalogOption } from '../config/catalog'
import { formatPrice } from '../config/pricing'
import { useT } from '../i18n/useT'
import { useUiStore } from '../store/useUiStore'
import { rovingKeyHandler } from './roving'

interface OptionRowProps<T extends CatalogOption> {
  id: string
  title: string
  options: readonly T[]
  value: T['id']
  onChange: (id: T['id']) => void
  /** Key of the rendered material sample for an option. */
  sampleKey: (option: T) => string
  /** Flat colour shown until the rendered sample is ready. */
  fallback: (option: T) => string
}

/** One radio group of material samples: picture, name, surcharge. */
export function OptionRow<T extends CatalogOption>({
  id,
  title,
  options,
  value,
  onChange,
  sampleKey,
  fallback,
}: OptionRowProps<T>) {
  const { l, lang } = useT()
  const samples = useUiStore((state) => state.samples)
  const onKeyDown = rovingKeyHandler(options, id, onChange)
  const group = useRef<HTMLDivElement>(null)

  // On narrow screens the row scrolls sideways; keep the selection in view.
  useEffect(() => {
    const row = group.current?.closest('.dock__options')
    const active = group.current?.querySelector<HTMLElement>('[aria-checked="true"]')
    if (!row || !active || typeof row.scrollTo !== 'function') return
    if (row.scrollWidth <= row.clientWidth) return
    const left = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2
    row.scrollTo({ left, behavior: 'smooth' })
  }, [value])

  return (
    <div ref={group} className="options" role="radiogroup" aria-label={title}>
      {options.map((option, index) => {
        const active = option.id === value
        const sample = samples[sampleKey(option)]
        const surcharge = option.price > 0 ? `+${formatPrice(option.price, lang)}` : null
        return (
          <button
            key={option.id}
            id={`${id}-${option.id}`}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={surcharge ? `${l(option.label)}, ${surcharge}` : l(option.label)}
            tabIndex={active ? 0 : -1}
            className="option"
            onClick={() => onChange(option.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            <span
              className="option__sample"
              style={{ '--sample': fallback(option) } as CSSProperties}
            >
              {sample && <img src={sample} alt="" draggable={false} />}
            </span>
            <span className="option__name">{l(option.label)}</span>
            <span className="option__price">{surcharge ?? '\u00a0'}</span>
          </button>
        )
      })}
    </div>
  )
}
