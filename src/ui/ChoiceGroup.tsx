import type { DescribedOption } from '../config/catalog'
import { formatPrice } from '../config/pricing'
import { useT } from '../i18n/useT'
import { rovingKeyHandler } from './roving'

interface ChoiceGroupProps<T extends DescribedOption> {
  id: string
  title: string
  options: readonly T[]
  value: T['id']
  onChange: (id: T['id']) => void
}

export function ChoiceGroup<T extends DescribedOption>({
  id,
  title,
  options,
  value,
  onChange,
}: ChoiceGroupProps<T>) {
  const { t, l, lang } = useT()
  const onKeyDown = rovingKeyHandler(options, id, onChange)

  return (
    <section className="group">
      <header className="group__head">
        <h2 className="group__title" id={`${id}-label`}>
          {title}
        </h2>
      </header>
      <div className="choices" role="radiogroup" aria-labelledby={`${id}-label`}>
        {options.map((option, index) => {
          const active = option.id === value
          return (
            <button
              key={option.id}
              id={`${id}-${option.id}`}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active ? 0 : -1}
              className={`choice${active ? ' is-active' : ''}`}
              onClick={() => onChange(option.id)}
              onKeyDown={(event) => onKeyDown(event, index)}
            >
              <span className="choice__label">{l(option.label)}</span>
              <span className="choice__price">
                {option.price > 0 ? `+${formatPrice(option.price, lang)}` : t('summary.included')}
              </span>
              <span className="choice__desc">{l(option.description)}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
