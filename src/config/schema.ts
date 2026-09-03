import { z } from 'zod'
import {
  ACCENTS,
  DEFAULT_CONFIG,
  ENGRAVING_MAX_LENGTH,
  FINISHES,
  PAD_COLORS,
  PAD_MATERIALS,
  SHELL_COLORS,
  type Config,
} from './catalog'

type IdTuple<T extends readonly { id: string }[]> = [T[number]['id'], ...T[number]['id'][]]
const ids = <T extends readonly { id: string }[]>(list: T) =>
  list.map((option) => option.id) as IdTuple<T>

/** Anything that is not a letter, digit, space or light punctuation. */
const DISALLOWED = /[^\p{L}\p{N} .,'&+-]/gu

/**
 * Normalises engraving text while the user types: strips disallowed
 * characters, collapses whitespace and enforces the length limit.
 * A trailing space is kept on purpose so typing "Hello World" works.
 */
export function sanitizeEngraving(raw: string): string {
  return raw.replace(DISALLOWED, '').replace(/\s+/g, ' ').trimStart().slice(0, ENGRAVING_MAX_LENGTH)
}

/**
 * Schema for untrusted input (URL parameters, storage). Every field falls
 * back to its default instead of failing, so a mangled link still opens.
 */
export const configSchema = z.object({
  shell: z.enum(ids(SHELL_COLORS)).catch(DEFAULT_CONFIG.shell),
  finish: z.enum(ids(FINISHES)).catch(DEFAULT_CONFIG.finish),
  pad: z.enum(ids(PAD_MATERIALS)).catch(DEFAULT_CONFIG.pad),
  padColor: z.enum(ids(PAD_COLORS)).catch(DEFAULT_CONFIG.padColor),
  accent: z.enum(ids(ACCENTS)).catch(DEFAULT_CONFIG.accent),
  engraving: z
    .string()
    .catch('')
    .transform((value) => sanitizeEngraving(value).trim()),
})

export function parseConfig(input: unknown): Config {
  const result = configSchema.safeParse(input)
  return result.success ? result.data : DEFAULT_CONFIG
}
