import { create } from 'zustand'

interface ToastMessage {
  readonly id: number
  readonly text: string
}

interface UiStore {
  readonly toast: ToastMessage | null
  readonly arDialogOpen: boolean
  showToast: (text: string) => void
  clearToast: () => void
  openAr: () => void
  closeAr: () => void
}

let toastCounter = 0

export const useUiStore = create<UiStore>()((set) => ({
  toast: null,
  arDialogOpen: false,
  showToast: (text) => set({ toast: { id: ++toastCounter, text } }),
  clearToast: () => set({ toast: null }),
  openAr: () => set({ arDialogOpen: true }),
  closeAr: () => set({ arDialogOpen: false }),
}))
