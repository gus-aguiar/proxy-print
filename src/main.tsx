import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque'
import './index.css'
import App from './App.tsx'
import { Privacy } from './Privacy.tsx'
import { PrintAtHome } from './PrintAtHome.tsx'
import { Support } from './Support.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {{ '/privacidade': <Privacy />, '/imprimir-em-casa': <PrintAtHome />, '/apoiar': <Support /> }[location.pathname.replace(/\/+$/, '')] ?? <App />}
  </StrictMode>,
)
