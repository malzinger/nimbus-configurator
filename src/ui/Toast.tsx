import { useEffect } from 'react'
import { useUiStore } from '../store/useUiStore'

export function Toast() {
  const toast = useUiStore((state) => state.toast)
  const clear = useUiStore((state) => state.clearToast)
  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(clear, 3200)
    return () => window.clearTimeout(id)
  }, [toast, clear])
  return (
    <div className={`toast${toast ? ' is-visible' : ''}`} role="status" aria-live="polite">
      {toast?.text}
    </div>
  )
}
