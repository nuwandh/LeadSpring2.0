import { useEffect } from 'react'
import { initCleanAnchors } from './lib/scroll.js'
import { useReveal } from './hooks/useReveal.js'
import MathGrid from './components/ui/MathGrid.jsx'
import Header from './components/layout/Header.jsx'
import Footer from './components/layout/Footer.jsx'
import Hero from './components/sections/Hero.jsx'
import Highlights from './components/sections/Highlights.jsx'
import About from './components/sections/About.jsx'
import Speakers from './components/sections/Speakers.jsx'
import Schedule from './components/sections/Schedule.jsx'
import Partners from './components/sections/Partners.jsx'
import Faq from './components/sections/Faq.jsx'
import Registration from './components/sections/Registration.jsx'
import Contact from './components/sections/Contact.jsx'

export default function App() {
  useEffect(() => initCleanAnchors(), [])
  useReveal()
  return (
    <>
      <MathGrid />
      <Header />
      <main>
        <Hero />
        <Highlights />
        <About />
        <Speakers />
        <Schedule />
        <Partners />
        <Faq />
        <Registration />
        <Contact />
      </main>
      <Footer />
    </>
  )
}
