import {
  ACCENTS,
  BASE_PRICE,
  CURRENCY,
  ENGRAVING_PRICE,
  FINISHES,
  PAD_COLORS,
  PAD_MATERIALS,
  SHELL_COLORS,
  findOption,
  type Config,
  type Lang,
  type Localized,
} from './catalog'

export interface PriceLine {
  readonly id: string
  readonly label: Localized
  readonly amount: number
}

export interface PriceBreakdown {
  readonly base: number
  /** Only options with a surcharge; included options are not listed. */
  readonly lines: readonly PriceLine[]
  readonly total: number
  readonly currency: string
}

const ENGRAVING_LABEL: Localized = { en: 'Engraving', de: 'Gravur' }

/** Pure pricing function: same config in, same breakdown out. */
export function computePrice(config: Config): PriceBreakdown {
  const lines: PriceLine[] = []
  const add = (id: string, label: Localized, amount: number) => {
    if (amount > 0) lines.push({ id, label, amount })
  }

  const shell = findOption(SHELL_COLORS, config.shell)
  add(`shell:${shell.id}`, shell.label, shell.price)
  const finish = findOption(FINISHES, config.finish)
  add(`finish:${finish.id}`, finish.label, finish.price)
  const pad = findOption(PAD_MATERIALS, config.pad)
  add(`pad:${pad.id}`, pad.label, pad.price)
  const padColor = findOption(PAD_COLORS, config.padColor)
  add(`padColor:${padColor.id}`, padColor.label, padColor.price)
  const accent = findOption(ACCENTS, config.accent)
  add(`accent:${accent.id}`, accent.label, accent.price)
  if (config.engraving.trim().length > 0) add('engraving', ENGRAVING_LABEL, ENGRAVING_PRICE)

  const total = lines.reduce((sum, line) => sum + line.amount, BASE_PRICE)
  return { base: BASE_PRICE, lines, total, currency: CURRENCY }
}

const LOCALES: Record<Lang, string> = { en: 'en-IE', de: 'de-DE' }

export function formatPrice(amount: number, lang: Lang, currency: string = CURRENCY): string {
  return new Intl.NumberFormat(LOCALES[lang], {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}
