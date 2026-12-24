import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

export const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches

function subscribe(onChange: () => void): () => void {
  if (typeof window.matchMedia !== 'function') return () => {}
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

/** Follows the system setting, also when it changes while the page is open. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => false)
}

export interface Spring {
  value: number
  velocity: number
}

/**
 * Critically damped spring step: fast start, soft landing, no overshoot, and
 * it can be redirected at any moment without a jump.
 */
export function stepSpring(spring: Spring, target: number, smoothTime: number, delta: number) {
  const omega = 2 / smoothTime
  const x = omega * delta
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
  const change = spring.value - target
  const temp = (spring.velocity + omega * change) * delta
  spring.velocity = (spring.velocity - omega * temp) * decay
  spring.value = target + (change + temp) * decay
}
