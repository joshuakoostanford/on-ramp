/* Shared rules for the generated site. Inlined into every exported page and evaluated directly by the tests. */
function toMinutes(time) {
  const [hours, mins] = String(time).split(':').map(Number)
  return hours * 60 + mins
}
/** Minutes from the end of a shift to a group start, on a 24-hour service day: a 00:15 start is 75 minutes after a 23:00 shift. */
function waitAfter(start, shiftEnd) {
  return (toMinutes(start) - toMinutes(shiftEnd) + 1440) % 1440
}
function fitsGroup(group, filter) {
  if (filter.subject && group.subject !== filter.subject) return false
  if (filter.format && group.format !== filter.format) return false
  if (filter.campus && group.campus !== filter.campus && group.campus !== 'Any campus') return false
  return !filter.shift || waitAfter(group.start, filter.shift) <= filter.within * 60
}
function isOpen(resource, time) {
  const now = toMinutes(time)
  const open = toMinutes(resource.open)
  const close = toMinutes(resource.close)
  return open <= close ? now >= open && now < close : now >= open || now < close
}
function sessionEnd(session) {
  return toMinutes(session.start) + session.minutes
}
function overlaps(a, b) {
  return a.id !== b.id && toMinutes(a.start) < sessionEnd(b) && toMinutes(b.start) < sessionEnd(a)
}
function clock(minutes) {
  const value = ((minutes % 1440) + 1440) % 1440
  const hours = Math.floor(value / 60)
  return (hours % 12 || 12) + ':' + String(value % 60).padStart(2, '0') + (hours < 12 ? ' AM' : ' PM')
}
function timeLabel(time) {
  return clock(toMinutes(time))
}
function waitLabel(minutes) {
  if (minutes === 0) return 'Starts as your shift ends'
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return 'Starts ' + [hours ? hours + ' h' : '', rest ? rest + ' min' : ''].filter(Boolean).join(' ') + ' after your shift'
}
function money(cents) {
  return '$' + (cents / 100).toFixed(2)
}
