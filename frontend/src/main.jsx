import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import 'bootstrap/dist/css/bootstrap.min.css'
import './styles/fonts.css'
import './styles/theme.css'
import './styles/parlour.css'
import './styles/seasons/summer.css'
import './styles/seasons/diwali.css'
import './styles/seasons/rainy.css'
import './styles/seasons/christmas.css'
import './styles/seasons/winter.css'
import './styles/seasons/holi.css'
import './styles/seasons/pongal.css'
import './styles/seasons/navratri.css'
import './styles/seasons/ganesh.css'
import './styles/seasons/raksha.css'
import './styles/seasons/eid.css'
import './styles/seasons/tricolour.css'
import './styles/staff.css'
import App from './app/App.jsx'

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => { /* offline support is optional */ })
  })
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
