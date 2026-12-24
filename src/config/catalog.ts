/**
 * Product catalogue: every configurable part, its options, prices and labels.
 * This is the single source of truth; the URL codec, pricing engine, UI and
 * 3D scene all derive from it.
 */

export type Lang = 'en' | 'de'
export type Localized = Readonly<Record<Lang, string>>

export interface CatalogOption {
  readonly id: string
  readonly label: Localized
  /** Surcharge in whole currency units on top of the base price. */
  readonly price: number
}

export interface ColorOption extends CatalogOption {
  readonly hex: string
}

export interface DescribedOption extends CatalogOption {
  readonly description: Localized
}

export const SHELL_COLORS = [
  { id: 'graphite', label: { en: 'Graphite', de: 'Graphit' }, hex: '#2c2f34', price: 0 },
  { id: 'silver', label: { en: 'Silver', de: 'Silber' }, hex: '#c9cdd3', price: 0 },
  { id: 'midnight', label: { en: 'Midnight', de: 'Mitternacht' }, hex: '#1e2b4a', price: 0 },
  { id: 'sage', label: { en: 'Sage', de: 'Salbei' }, hex: '#8a9c7e', price: 0 },
  { id: 'sand', label: { en: 'Sand', de: 'Sand' }, hex: '#d9c9a6', price: 0 },
  { id: 'burgundy', label: { en: 'Burgundy', de: 'Bordeaux' }, hex: '#702437', price: 20 },
] as const satisfies readonly ColorOption[]

export const FINISHES = [
  {
    id: 'matte',
    label: { en: 'Matte', de: 'Matt' },
    description: { en: 'Soft-touch polymer', de: 'Soft-Touch-Polymer' },
    price: 0,
  },
  {
    id: 'anodized',
    label: { en: 'Anodised', de: 'Eloxiert' },
    description: { en: 'Bead-blasted aluminium', de: 'Gestrahltes Aluminium' },
    price: 40,
  },
  {
    id: 'gloss',
    label: { en: 'Gloss', de: 'Glanz' },
    description: { en: 'Piano lacquer', de: 'Klavierlack' },
    price: 30,
  },
] as const satisfies readonly DescribedOption[]

export const PAD_MATERIALS = [
  {
    id: 'protein',
    label: { en: 'Protein leather', de: 'Kunstleder' },
    description: { en: 'Vegan, easy-care', de: 'Vegan, pflegeleicht' },
    price: 0,
  },
  {
    id: 'nappa',
    label: { en: 'Nappa leather', de: 'Nappaleder' },
    description: { en: 'Full-grain, breaks in over time', de: 'Vollnarbig, trägt sich ein' },
    price: 60,
  },
  {
    id: 'velour',
    label: { en: 'Velour', de: 'Velours' },
    description: { en: 'Breathable fabric', de: 'Atmungsaktiver Stoff' },
    price: 40,
  },
] as const satisfies readonly DescribedOption[]

export const PAD_COLORS = [
  { id: 'black', label: { en: 'Black', de: 'Schwarz' }, hex: '#1b1b1e', price: 0 },
  { id: 'charcoal', label: { en: 'Charcoal', de: 'Anthrazit' }, hex: '#3f4146', price: 0 },
  { id: 'tan', label: { en: 'Tan', de: 'Cognac' }, hex: '#9c6b3f', price: 0 },
  { id: 'cream', label: { en: 'Cream', de: 'Creme' }, hex: '#e7ddcb', price: 0 },
] as const satisfies readonly ColorOption[]

export const ACCENTS = [
  { id: 'steel', label: { en: 'Steel', de: 'Stahl' }, hex: '#d9dce1', price: 0 },
  {
    id: 'blackchrome',
    label: { en: 'Black chrome', de: 'Schwarzchrom' },
    hex: '#2c2c30',
    price: 20,
  },
  { id: 'gold', label: { en: 'Gold', de: 'Gold' }, hex: '#dcb86f', price: 50 },
  { id: 'copper', label: { en: 'Copper', de: 'Kupfer' }, hex: '#c9875b', price: 35 },
] as const satisfies readonly ColorOption[]

export type ShellColorId = (typeof SHELL_COLORS)[number]['id']
export type FinishId = (typeof FINISHES)[number]['id']
export type PadMaterialId = (typeof PAD_MATERIALS)[number]['id']
export type PadColorId = (typeof PAD_COLORS)[number]['id']
export type AccentId = (typeof ACCENTS)[number]['id']

/** A complete, valid product configuration. */
export interface Config {
  readonly shell: ShellColorId
  readonly finish: FinishId
  readonly pad: PadMaterialId
  readonly padColor: PadColorId
  readonly accent: AccentId
  /** Free text, already sanitised (see schema.ts). Empty string = no engraving. */
  readonly engraving: string
}

export const DEFAULT_CONFIG: Config = {
  shell: 'graphite',
  finish: 'matte',
  pad: 'protein',
  padColor: 'black',
  accent: 'steel',
  engraving: '',
}

export const BASE_PRICE = 299
export const ENGRAVING_PRICE = 15
export const ENGRAVING_MAX_LENGTH = 12
export const CURRENCY = 'EUR'

export function findOption<T extends CatalogOption>(list: readonly T[], id: T['id']): T {
  const option = list.find((candidate) => candidate.id === id)
  if (!option) throw new Error(`Unknown catalogue option "${id}"`)
  return option
}
