import { create } from 'zustand'
import { DEFAULT_CONFIG, type Config, type Lang } from '../config/catalog'
import { sanitizeEngraving } from '../config/schema'

interface ConfigStore {
  readonly config: Config
  readonly lang: Lang
  update: (patch: Partial<Config>) => void
  replace: (config: Config) => void
  reset: () => void
  setLang: (lang: Lang) => void
}

/**
 * Application state. The URL mirrors `config` (see urlSync.ts), so this store
 * is the in-memory view of the address bar rather than a second source of truth.
 */
export const useConfigStore = create<ConfigStore>()((set) => ({
  config: DEFAULT_CONFIG,
  lang: 'en',
  update: (patch) =>
    set((state) => ({
      config: {
        ...state.config,
        ...patch,
        ...(patch.engraving !== undefined ? { engraving: sanitizeEngraving(patch.engraving) } : {}),
      },
    })),
  replace: (config) => set({ config }),
  reset: () => set({ config: DEFAULT_CONFIG }),
  setLang: (lang) => set({ lang }),
}))
