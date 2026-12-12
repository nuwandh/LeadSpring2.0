// Webinar series: ONE place for every webinar.
//   n         number shown in the list
//   name      title
//   date      date line shown to visitors
//   link      external registration link. Leave '' until it is ready.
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
    date: '17 Dec 2026',
    link: '',
    closesAt: '2026-12-17T19:00:00+05:30',
  },
  {
    n: '03',
    name: 'Beyond the Board (Managing & Growing a Business)',
    description: 'Sustaining and expanding a business.',
    date: 'Around 7 Jan 2027 (tentative)',
    link: '',
    closesAt: null,
  },
]
