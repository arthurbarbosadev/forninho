import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { Provedor } from './store'
import Publico from './paginas/Publico'
import { SLUG_OK } from './online'
import { Portao } from './licenca'
import './protecao'

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}))
}

const slug = decodeURIComponent(location.pathname.slice(1)).replace(/\/$/, '').toLowerCase()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {slug !== 'app' && SLUG_OK.test(slug) ? (
      <Publico slug={slug} />
    ) : (
      <Portao>
        <Provedor>
          <App />
        </Provedor>
      </Portao>
    )}
  </StrictMode>,
)
