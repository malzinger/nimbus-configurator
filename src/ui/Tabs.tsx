import { useLayoutEffect, useRef, type KeyboardEvent } from 'react'
import type { StringKey } from '../i18n/strings'
import { useT } from '../i18n/useT'
import { SECTIONS, useUiStore, type SectionId } from '../store/useUiStore'
import { PANEL_ID, tabId } from './dockIds'

const TITLES: Record<SectionId, StringKey> = {
  shell: 'section.shell',
  finish: 'section.finish',
  pad: 'section.pad',
  accent: 'section.accent',
  engraving: 'section.engraving',
}

/** The five things that can be configured. The marker slides to the open one. */
export function Tabs() {
  const section = useUiStore((state) => state.section)
  const exploded = useUiStore((state) => state.exploded)
  const setSection = useUiStore((state) => state.setSection)
  const { t, lang } = useT()
  const list = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = list.current
    if (!element) return
    const update = () => {
      const active = element.querySelector<HTMLElement>('[aria-selected="true"]')
      if (!active) return
      element.style.setProperty('--marker-x', `${active.offsetLeft}px`)
      element.style.setProperty('--marker-w', `${active.offsetWidth}px`)
      if (element.scrollWidth > element.clientWidth) {
        const left = active.offsetLeft - (element.clientWidth - active.offsetWidth) / 2
        element.scrollTo?.({ left, behavior: 'smooth' })
      }
    }
    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [section, lang])

  const onKeyDown = (event: KeyboardEvent) => {
    const index = SECTIONS.indexOf(section)
    const moves: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: SECTIONS.length - 1,
    }
    const target = moves[event.key]
    if (target === undefined) return
    event.preventDefault()
    const next = SECTIONS[(target + SECTIONS.length) % SECTIONS.length]!
    setSection(next)
    document.getElementById(tabId(next))?.focus()
  }

  return (
    <div
      ref={list}
      className="tabs"
      role="tablist"
      aria-label={t('panel.label')}
      data-quiet={exploded || undefined}
      onKeyDown={onKeyDown}
    >
      {SECTIONS.map((id) => (
        <button
          key={id}
          id={tabId(id)}
          type="button"
          role="tab"
          aria-selected={section === id}
          aria-controls={PANEL_ID}
          tabIndex={section === id ? 0 : -1}
          className="tab"
          onClick={() => setSection(id)}
        >
          {t(TITLES[id])}
        </button>
      ))}
    </div>
  )
}
