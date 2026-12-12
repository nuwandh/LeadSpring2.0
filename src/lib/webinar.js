// Registration state of one webinar. Checked against the visitor's clock.
//  closesAt passed -> 'closed'; else no link -> 'soon'; else 'open'.
export function webinarStatus(w, now = Date.now()) {
  if (w.closesAt && now >= new Date(w.closesAt).getTime()) return 'closed'
  if (!w.link || !w.link.trim()) return 'soon'
  return 'open'
}
