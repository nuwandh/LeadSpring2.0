import { useEffect } from 'react'
import { initCleanAnchors } from '../../lib/scroll.js'
import { useReveal } from '../../hooks/useReveal.js'
import MathGrid from '../ui/MathGrid.jsx'
import Header from './Header.jsx'
import Footer from './Footer.jsx'

// Every page is wrapped in this: the same header and footer, the background grid, smooth in-page
// links ("/#about" from any page), and the reveal animations. `title` sets the browser tab title.
export default function SiteLayout({ title, children }) {
  useEffect(() => {
    if (title) document.title = title
  }, [title])
  useEffect(() => initCleanAnchors(), [])
  useReveal()
  return (
    <>
      <MathGrid />
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  )
}
