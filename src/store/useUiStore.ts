import { create } from 'zustand'

/** The dock shows one of these at a time, and the camera follows. */
export const SECTIONS = ['shell', 'finish', 'pad', 'accent', 'engraving'] as const
export type SectionId = (typeof SECTIONS)[number]

interface ToastMessage {
  readonly id: number
  readonly text: string
}

/** Pixels of the stage that are covered by interface, top and bottom. */
export interface StageInsets {
  readonly top: number
  readonly bottom: number
}

interface UiStore {
  readonly toast: ToastMessage | null
  readonly arDialogOpen: boolean
  readonly section: SectionId
  /** Right ear cup pulled apart to show its construction. */
  readonly exploded: boolean
  readonly insets: StageInsets
  /** Shaders are compiled and the product can be drawn. */
  readonly stageReady: boolean
  /** Rendered material samples, keyed by `sampleKey`. */
  readonly samples: Readonly<Record<string, string>>
  showToast: (text: string) => void
  clearToast: () => void
  openAr: () => void
  closeAr: () => void
  setSection: (section: SectionId) => void
  setExploded: (exploded: boolean) => void
  setInsets: (insets: Partial<StageInsets>) => void
  addSamples: (samples: Record<string, string>) => void
  setStageReady: () => void
}

let toastCounter = 0

export const useUiStore = create<UiStore>()((set) => ({
  toast: null,
  arDialogOpen: false,
  section: 'shell',
  exploded: false,
  insets: { top: 0, bottom: 0 },
  stageReady: false,
  samples: {},
  showToast: (text) => set({ toast: { id: ++toastCounter, text } }),
  clearToast: () => set({ toast: null }),
  openAr: () => set({ arDialogOpen: true }),
  closeAr: () => set({ arDialogOpen: false }),
  // Picking an option group always brings the product back together.
  setSection: (section) => set({ section, exploded: false }),
  setExploded: (exploded) => set({ exploded }),
  setInsets: (insets) =>
    set((state) => {
      const next = { ...state.insets, ...insets }
      return next.top === state.insets.top && next.bottom === state.insets.bottom
        ? state
        : { insets: next }
    }),
  setStageReady: () => set({ stageReady: true }),
  addSamples: (samples) => set((state) => ({ samples: { ...state.samples, ...samples } })),
}))
