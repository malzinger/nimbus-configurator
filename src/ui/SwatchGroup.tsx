import type { CSSProperties } from 'react'
import type { ColorOption } from '../config/catalog'
import { formatPrice } from '../config/pricing'
import { useT } from '../i18n/useT'
import { rovingKeyHandler } from './roving'

interface SwatchGroupProps<T extends ColorOption> {
  id: string
  title: string
  options: readonly T[]
  value: T['id']
  onChange: (id: T['id']) => void
  /** Render swatches with a metallic gradient instead of a flat fill. */
  metallic?: boolean
}

export function SwatchGroup<T extends ColorOption>({
  id,
  title,
  options,
  value,
  onChange,
  metallic = false,
}: SwatchGroupProps<T>) {
  const { l, lang } = useT()
  const selected = options.find((option) => option.id === value)
  const onKeyDown = rovingKeyHandler(options, id, onChange)

  return (
    <section className="group">
      <header className="group__head">
        <h2 className="group__title" id={`${id}-label`}>
          {title}
        </h2>
        {selected && (
          <span className="group__value">
            {l(selected.label)}
            {selected.price > 0 ? ` · +${formatPrice(selected.price, lang)}` : ''}
          </span>
        )}
      </header>
      <div className="swatches" role="radiogroup" aria-labelledby={`${id}-label`}>
        {options.map((option, index) => {
          const active = option.id === value
          const name =
            option.price > 0
              ? `${l(option.label)}, +${formatPrice(option.price, lang)}`
              : l(option.label)
          return (
            <button
              key={option.id}
              id={`${id}-${option.id}`}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={name}
              title={name}
              tabIndex={active ? 0 : -1}
              className={`swatch${active ? ' is-active' : ''}${metallic ? ' swatch--metal' : ''}`}
              style={{ '--swatch': option.hex } as CSSProperties}
              onClick={() => onChange(option.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
            />
          )
        })}
      </div>
    </section>
  )
}
