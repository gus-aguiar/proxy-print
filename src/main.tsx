import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque'
import './index.css'
import App from './App.tsx'
import { Privacy } from './Privacy.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {location.pathname.replace(/\/+$/, '') === '/privacidade' ? <Privacy /> : <App />}
  </StrictMode>,
)
