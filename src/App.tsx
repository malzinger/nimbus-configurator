import { useEffect, useLayoutEffect } from 'react'
import { STUDIO_SETS } from './config/sets'
import { useT } from './i18n/useT'
import { Scene } from './scene/Scene'
import { startUrlSync } from './store/urlSync'
import { useConfigStore } from './store/useConfigStore'
import { useUiStore } from './store/useUiStore'
import { ArDialog } from './ui/ArDialog'
import { ArOverlay } from './ui/ArOverlay'
import { CaptionLayer } from './ui/CaptionLayer'
import { Dock } from './ui/Dock'
import { Header } from './ui/Header'
import { Toast } from './ui/Toast'

/** The page wears the colour of the product. The tones are animated in base.css. */
function useStudioColors() {
  const shell = useConfigStore((state) => state.config.shell)
  const ready = useUiStore((state) => state.stageReady)
  // Later changes cross-fade; the first colours are simply there.
  useEffect(() => {
    document.documentElement.toggleAttribute('data-ready', ready)
  }, [ready])
  useLayoutEffect(() => {
    const root = document.documentElement
    const { light, paper, shade, ink } = STUDIO_SETS[shell]
    root.style.setProperty('--light', light)
    root.style.setProperty('--paper', paper)
    root.style.setProperty('--shade', shade)
    root.style.setProperty('--ink', ink)
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light)
  }, [shell])
}

export function App() {
  const { t, lang } = useT()
  useStudioColors()

  useEffect(() => startUrlSync(), [])
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  // Links from the QR code carry ?ar=1 so the phone lands directly in the AR flow.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('ar') === '1') {
      useUiStore.getState().openAr()
    }
  }, [])

  return (
    <div className="app">
      <main className="stage" aria-label={t('stage.label')}>
        <Scene />
        <CaptionLayer />
      </main>
      <Header />
      <Dock />
      <ArDialog />
      <ArOverlay />
      <Toast />
    </div>
  )
}
