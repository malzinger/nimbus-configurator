import { create } from 'zustand'

interface ArStore {
  /** Active WebXR session, null outside AR. */
  readonly session: XRSession | null
  /** Set by the UI to ask the in-canvas bridge to start a session. */
  readonly requested: boolean
  /** True once the user tapped to lock the model to a surface. */
  readonly placed: boolean
  readonly error: string | null
  request: () => void
  setSession: (session: XRSession | null) => void
  setPlaced: (placed: boolean) => void
  setError: (error: string | null) => void
}

export const useArStore = create<ArStore>()((set) => ({
  session: null,
  requested: false,
  placed: false,
  error: null,
  request: () => set({ requested: true, error: null }),
  setSession: (session) => set({ session, placed: false, requested: session !== null }),
  setPlaced: (placed) => set({ placed }),
  setError: (error) => set({ error, requested: false }),
}))
