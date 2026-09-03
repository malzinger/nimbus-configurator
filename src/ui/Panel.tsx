import { ACCENTS, FINISHES, PAD_COLORS, PAD_MATERIALS, SHELL_COLORS } from '../config/catalog'
import { useT } from '../i18n/useT'
import { useConfigStore } from '../store/useConfigStore'
import { Actions } from './Actions'
import { ChoiceGroup } from './ChoiceGroup'
import { EngravingField } from './EngravingField'
import { Summary } from './Summary'
import { SwatchGroup } from './SwatchGroup'

export function Panel() {
  const config = useConfigStore((state) => state.config)
  const update = useConfigStore((state) => state.update)
  const { t } = useT()
  return (
    <aside className="panel" aria-label={t('panel.label')}>
      <div className="panel__scroll">
        <SwatchGroup
          id="shell"
          title={t('section.shell')}
          options={SHELL_COLORS}
          value={config.shell}
          onChange={(shell) => update({ shell })}
        />
        <ChoiceGroup
          id="finish"
          title={t('section.finish')}
          options={FINISHES}
          value={config.finish}
          onChange={(finish) => update({ finish })}
        />
        <ChoiceGroup
          id="pad"
          title={t('section.pad')}
          options={PAD_MATERIALS}
          value={config.pad}
          onChange={(pad) => update({ pad })}
        />
        <SwatchGroup
          id="padColor"
          title={t('section.padColor')}
          options={PAD_COLORS}
          value={config.padColor}
          onChange={(padColor) => update({ padColor })}
        />
        <SwatchGroup
          id="accent"
          title={t('section.accent')}
          options={ACCENTS}
          value={config.accent}
          onChange={(accent) => update({ accent })}
          metallic
        />
        <EngravingField />
        <Summary />
      </div>
      <Actions />
    </aside>
  )
}
