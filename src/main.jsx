import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import HomePage from './components/pages/HomePage.jsx'
import WebinarsPage from './components/pages/WebinarsPage.jsx'
import PitchPerfectPage from './components/pages/PitchPerfectPage.jsx'
import RegisterPage from './components/pages/RegisterPage.jsx'
import SubmitPage from './components/pages/SubmitPage.jsx'

// No router library: the page is chosen from the URL path. vercel.json rewrites every path listed
// here to index.html so a refresh works. Keep this table and the rewrites in vercel.json in step.
const routes = {
  '/': HomePage,
  '/webinars': WebinarsPage,
  '/pitch-perfect': PitchPerfectPage,
  '/pitch-perfect/register': RegisterPage,
  '/pitch-perfect/submit': SubmitPage,
}

const path = window.location.pathname.replace(/\/+$/, '') || '/'
const Page = routes[path] || HomePage

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Page />
  </StrictMode>,
)
