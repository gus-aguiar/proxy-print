import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/bricolage-grotesque'
import './index.css'
import App from './App.tsx'
import { Privacy } from './Privacy.tsx'
import { PrintAtHome } from './PrintAtHome.tsx'
import { Support } from './Support.tsx'
import { News } from './News.tsx'
import { HomeScreenTip } from './Fullscreen.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HomeScreenTip />
    {{ '/privacidade': <Privacy />, '/imprimir-em-casa': <PrintAtHome />, '/apoiar': <Support />, '/novidades': <News /> }[location.pathname.replace(/\/+$/, '')] ?? <App />}
  </StrictMode>,
)
