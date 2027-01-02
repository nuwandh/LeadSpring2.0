// Webinar series: ONE place for every webinar.
//   n         number shown in the list
//   name      title
//   date      date line shown to visitors
//   time      optional time line shown next to the date (leave out when not known)
//   link      external registration link. Leave '' until it is ready (kept once here, never repeated elsewhere).
//   closesAt  ISO time (Sri Lanka, +05:30) when registration closes. null = not set yet.
// Button: closesAt passed -> "Registration closed"; else no link -> "Opens soon"; else "Register".
export const schedule = [
  {
    n: '01',
    name: 'Beyond a Pawn (Becoming a Leader)',
    description: 'Building leadership qualities as an undergrad.',
    date: '3 Dec 2026',
    link: '',
    closesAt: '2026-12-03T23:59:00+05:30', // date only; the exact closing time was not given
  },
  {
    n: '02',
    name: 'Beyond Checkmate (From Idea to Enterprise)',
    description: 'Turning an idea into a viable business.',
    date: '21 Dec 2026',
    time: '7:00 PM to 8:30 PM',
    link: 'https://docs.google.com/forms/d/e/1FAIpQLSe2FcjgHzDcc9jyaH7h6-UlSchHarA_cBk2VYWJ2WNPr1zfdw/viewform?usp=header',
    closesAt: '2026-12-21T19:00:00+05:30',
  },
  {
    n: '03',
    name: 'Beyond the Board (Managing & Growing a Business)',
    description: 'Sustaining and expanding a business.',
    date: '7 Jan 2027',
    time: '7:00 PM to 8:30 PM',
    link: '',
    closesAt: '2027-01-07T19:00:00+05:30',
  },
]
