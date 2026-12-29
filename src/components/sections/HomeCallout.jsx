import RegisterCallout from '../ui/RegisterCallout.jsx'

// Home page: smaller "register now" block under the event cards (its own section, not inside a clickable card).
export default function HomeCallout() {
  return (
    <section aria-label="Register now" className="w-full py-10 lg:py-16 text-heading relative">
      <div className="max-w-[1100px] mx-auto px-5 sm:px-8 md:px-16">
        <RegisterCallout compact />
      </div>
    </section>
  )
}
