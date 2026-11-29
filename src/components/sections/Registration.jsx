import { sections } from '../../content/event.js'
import SectionHeading from '../ui/SectionHeading.jsx'
import GridBackground from '../ui/GridBackground.jsx'
import RegistrationForm from '../registration/RegistrationForm.jsx'

export default function Registration() {
  const s = sections.register
  return (
    <section id="register" className="w-full py-16 lg:py-[160px] bg-page/75 text-heading relative overflow-hidden">
      <GridBackground bottom bottomH="h-[480px]" glow />
      <div className="max-w-[1440px] mx-auto px-5 sm:px-8 md:px-16 flex flex-col items-center relative z-10">
        <div className="mb-10 lg:mb-16 max-w-xl">
          <SectionHeading align="center" tag={s.tag} before={s.before} gold={s.gold} after={s.after} sub={s.sub} />
        </div>
        <div data-reveal="fade" className="w-full max-w-[620px] p-6 sm:p-12 rounded-3xl frosted-glass">
          <RegistrationForm />
        </div>
      </div>
    </section>
  )
}
