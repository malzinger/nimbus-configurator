import type { KeyboardEvent } from 'react'

/**
 * Arrow-key navigation for a group of role="radio" buttons (roving tabindex):
 * moves the selection and focus to the next or previous option, wrapping around.
 */
export function rovingKeyHandler<T extends { readonly id: string }>(
  options: readonly T[],
  groupId: string,
  onChange: (id: T['id']) => void,
) {
  return (event: KeyboardEvent<HTMLElement>, index: number) => {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0
    if (step === 0) return
    event.preventDefault()
    const next = options[(index + step + options.length) % options.length]
    if (!next) return
    onChange(next.id)
    document.getElementById(`${groupId}-${next.id}`)?.focus()
  }
}
