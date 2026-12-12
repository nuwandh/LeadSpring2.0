import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import PitchPerfectPage from './components/pages/PitchPerfectPage.jsx'

// No router library: the page is chosen from the URL path. vercel.json rewrites /pitch-perfect
// to index.html so a refresh works.
const path = window.location.pathname.replace(/\/+$/, '')
const Page = path === '/pitch-perfect' ? PitchPerfectPage : App

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
