import { useEffect, useRef } from 'react'
import {
  ACCENTS,
  FINISHES,
  PAD_COLORS,
  PAD_MATERIALS,
  SHELL_COLORS,
  findOption,
} from '../config/catalog'
import { useT } from '../i18n/useT'
import { accentSampleKey, padSampleKey, shellSampleKey } from '../scene/samples'
import { useConfigStore } from '../store/useConfigStore'
import { useUiStore } from '../store/useUiStore'
import { Checkout } from './Checkout'
import { PANEL_ID, tabId } from './dockIds'
import { EngravingField } from './EngravingField'
import { OptionRow } from './OptionRow'
import { Tabs } from './Tabs'

function OpenSection() {
  const section = useUiStore((state) => state.section)
  const config = useConfigStore((state) => state.config)
  const update = useConfigStore((state) => state.update)
  const { t } = useT()
  const shellHex = findOption(SHELL_COLORS, config.shell).hex
  const padHex = findOption(PAD_COLORS, config.padColor).hex

  switch (section) {
    case 'shell':
      return (
        <OptionRow
          id="shell"
          title={t('section.shell')}
          options={SHELL_COLORS}
          value={config.shell}
          onChange={(shell) => update({ shell })}
          sampleKey={(option) => shellSampleKey(option.id, config.finish)}
          fallback={(option) => option.hex}
        />
      )
    case 'finish':
      return (
        <OptionRow
          id="finish"
          title={t('section.finish')}
          options={FINISHES}
          value={config.finish}
          onChange={(finish) => update({ finish })}
          sampleKey={(option) => shellSampleKey(config.shell, option.id)}
          fallback={() => shellHex}
        />
      )
    case 'pad':
      return (
        <>
          <OptionRow
            id="pad"
            title={t('section.pad')}
            options={PAD_MATERIALS}
            value={config.pad}
            onChange={(pad) => update({ pad })}
            sampleKey={(option) => padSampleKey(option.id, config.padColor)}
            fallback={() => padHex}
          />
          <span className="dock__divider" aria-hidden="true" />
          <OptionRow
            id="padColor"
            title={t('section.padColor')}
            options={PAD_COLORS}
            value={config.padColor}
            onChange={(padColor) => update({ padColor })}
            sampleKey={(option) => padSampleKey(config.pad, option.id)}
            fallback={(option) => option.hex}
          />
        </>
      )
    case 'accent':
      return (
        <OptionRow
          id="accent"
          title={t('section.accent')}
          options={ACCENTS}
          value={config.accent}
          onChange={(accent) => update({ accent })}
          sampleKey={(option) => accentSampleKey(option.id)}
          fallback={(option) => option.hex}
        />
      )
    case 'engraving':
      return <EngravingField />
  }
}

/** Everything that can be changed, along the front edge of the studio floor. */
export function Dock() {
  const section = useUiStore((state) => state.section)
  const exploded = useUiStore((state) => state.exploded)
  const setExploded = useUiStore((state) => state.setExploded)
  const setInsets = useUiStore((state) => state.setInsets)
  const { t } = useT()
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const measure = () => {
      const bottom = element.offsetHeight
      document.documentElement.style.setProperty('--dock-height', `${bottom}px`)
      setInsets({ bottom })
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [setInsets])

  return (
    <section ref={ref} className="dock" aria-label={t('panel.label')}>
      <div className="dock__tools">
        <button
          type="button"
          className="button button--quiet"
          onClick={() => setExploded(!exploded)}
        >
          {t(exploded ? 'explode.close' : 'explode.open')}
        </button>
      </div>
      <div className="dock__main">
        <div
          id={PANEL_ID}
          role="tabpanel"
          aria-labelledby={tabId(section)}
          className="dock__options"
          data-section={section}
          key={section}
        >
          <OpenSection />
        </div>
        <Tabs />
      </div>
      <Checkout />
    </section>
  )
}
