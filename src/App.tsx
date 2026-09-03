import { useEffect } from 'react'
import { useT } from './i18n/useT'
import { Scene } from './scene/Scene'
import { startUrlSync } from './store/urlSync'
import { useUiStore } from './store/useUiStore'
import { ArDialog } from './ui/ArDialog'
import { ArOverlay } from './ui/ArOverlay'
import { Header } from './ui/Header'
import { Panel } from './ui/Panel'
import { Toast } from './ui/Toast'

export function App() {
  const { t } = useT()

  useEffect(() => startUrlSync(), [])

  // Links from the QR code carry ?ar=1 so the phone lands directly in the AR flow.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('ar') === '1') {
      useUiStore.getState().openAr()
    }
  }, [])

  return (
    <div className="app">
      <Header />
      <main className="stage" aria-label={t('stage.label')}>
        <Scene />
        <p className="stage__hint" aria-hidden="true">
          {t('hint.controls')}
        </p>
      </main>
      <Panel />
      <ArDialog />
      <ArOverlay />
      <Toast />
    </div>
  )
}
