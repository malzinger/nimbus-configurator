import { DEFAULT_CONFIG, type Config } from './catalog'
import { parseConfig } from './schema'

/** Query parameter per config field. `text` instead of `engraving` keeps links short. */
export const PARAM_KEYS = {
  shell: 'shell',
  finish: 'finish',
  pad: 'pad',
  padColor: 'padColor',
  accent: 'accent',
  engraving: 'text',
} as const satisfies Record<keyof Config, string>

type ConfigKey = keyof Config
const KEYS = Object.keys(PARAM_KEYS) as ConfigKey[]

/**
 * Serialises a config to a query string. Defaults are omitted, so the
 * default build has an empty query and links only carry what was changed.
 */
export function encodeConfig(config: Config): string {
  const params = new URLSearchParams()
  for (const key of KEYS) {
    const value = key === 'engraving' ? config.engraving.trim() : config[key]
    if (value !== DEFAULT_CONFIG[key]) params.set(PARAM_KEYS[key], value)
  }
  return params.toString()
}

/**
 * Parses a query string (with or without a leading "?") into a valid config.
 * Unknown parameters are ignored, invalid values fall back to defaults.
 */
export function decodeConfig(search: string): Config {
  const params = new URLSearchParams(search)
  const raw: Partial<Record<ConfigKey, string>> = {}
  for (const key of KEYS) {
    const value = params.get(PARAM_KEYS[key])
    if (value !== null) raw[key] = value
  }
  return parseConfig(raw)
}

/** Absolute, shareable URL for a config, optionally with extra flags such as `ar=1`. */
export function buildShareUrl(
  config: Config,
  location: Pick<Location, 'origin' | 'pathname'>,
  extra?: Record<string, string>,
): string {
  const params = new URLSearchParams(encodeConfig(config))
  if (extra) for (const [key, value] of Object.entries(extra)) params.set(key, value)
  const query = params.toString()
  return `${location.origin}${location.pathname}${query ? `?${query}` : ''}`
}
