import { event } from '../../content/event.js'
import SiteLayout from '../layout/SiteLayout.jsx'
import Hero from '../sections/Hero.jsx'
import Highlights from '../sections/Highlights.jsx'
import About from '../sections/About.jsx'
import EventCards from '../sections/EventCards.jsx'
import HomeCallout from '../sections/HomeCallout.jsx'
import Partners from '../sections/Partners.jsx'
import Faq from '../sections/Faq.jsx'
import Contact from '../sections/Contact.jsx'

// "/" : general information only. The webinars and Pitch Perfect have their own pages.
export default function HomePage() {
  return (
    <SiteLayout title={`${event.wordmark} – Webinar Series | IEEE SLIIT`}>
      <Hero />
      <Highlights />
      <About />
      <EventCards />
      <HomeCallout />
      <Partners />
      <Faq />
      <Contact />
    </SiteLayout>
  )
}
