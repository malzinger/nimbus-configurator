import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/base.css'
import './styles/components.css'
import './styles/overlays.css'
import { App } from './App'
import { hydrateFromUrl } from './store/urlSync'

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

hydrateFromUrl()

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
