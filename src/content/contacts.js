// Organising team contacts. Phone numbers only. `tel` is the dialling number with no spaces;
// `phone` is what people read.
// To add a photo later: put the image in public/images/team/ and add one line to that person:
//   image: '/images/team/<file>.webp',
// Without `image`, the card shows the person's initials.
export const contact = {
  tag: 'CONTACT',
  before: 'Get in',
  gold: 'Touch',
  sub: 'Questions about Lead Spring 2.0 or Pitch Perfect? Reach out to our organising team.',
}

export const contacts = [
  { role: 'Chair', name: 'Nadun Bopitiya', phone: '+94 71 850 8025', tel: '+94718508025', image: '/images/team/chairperson.webp' },
  { role: 'Vice Chair', name: 'Achin Chandrasiri', phone: '+94 71 402 0860', tel: '+94714020860', image: '/images/team/co-chairperson.webp' },
  { role: 'Program Co-Lead', name: 'Risadi Weerasinghe', phone: '+94 72 725 0101', tel: '+94727250101', image: '/images/team/program-co-lead-01.webp' },
  { role: 'Program Co-Lead', name: 'Siluni Geevindi', phone: '+94 77 393 5677', tel: '+94773935677', image: '/images/team/program-co-lead-02.webp' },
  { role: 'Secretary Lead', name: 'Yasitha Buddhima', phone: '+94 76 126 2740', tel: '+94761262740', image: '/images/team/secretary-lead.webp' },
]
