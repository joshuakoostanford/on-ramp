import type { Campus } from '../data/seed'
import { composeWorkshop } from './workshopComposer'

export type ExpansionBrief = { sourceId: string; target: string; focus: string; attendance: number }
export type ExpansionPlan = NonNullable<ReturnType<typeof planExpansion>>

type WithExpansionWorkshops<T> = T extends Campus ? Omit<T, 'workshops'> & {
  provenance?: 'illustrative'
  workshops: (Campus['workshops'][number] & { provenance?: 'illustrative' })[]
} : never

export type ExpansionStation = WithExpansionWorkshops<Campus>

export function withExpansionWorkshop(station: ExpansionStation, objective: string, sourceName: string): ExpansionStation {
  const planned = {
    id: station.id + '-workshop', status: 'planned' as const, provenance: 'illustrative' as const,
    title: objective.replace(/[.!?]+$/, '') + ' workshop', detail: 'Illustrative plan from ' + sourceName + '. No workshop is confirmed.',
  }
  const entry = station.workshops.find(({ id }) => id === planned.id)
  if (station.provenance === 'illustrative' && entry?.title === planned.title && entry.detail === planned.detail &&
    entry.status === planned.status && entry.provenance === planned.provenance) return station
  return { ...station, provenance: 'illustrative', workshops: [...station.workshops.filter(({ id }) => id !== planned.id), planned] }
}

export function planExpansion(campuses: Campus[], brief: ExpansionBrief) {
  const source = campuses.find(({ id, status }) => id === brief.sourceId && status === 'documented-active')
  const name = brief.target.trim().replace(/\s+/g, ' ')
  const focus = brief.focus.trim()
  if (!source || !name || !focus || !Number.isInteger(brief.attendance) || brief.attendance < 1 || brief.attendance > 120) return null
  const existing = campuses.find((campus) => campus.name.toLowerCase() === name.toLowerCase())
  if (existing && existing.status !== 'prospective') return null
  const slug = name.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const baseId = 'expansion-' + (slug || 'station')
  let id = baseId
  for (let suffix = 2; campuses.some((campus) => campus.id === id); suffix++) id = baseId + '-' + suffix
  const station: Campus = existing ? { ...existing, status: 'illustrative-new' } : {
    id, name, status: 'illustrative-new', leader: null, successor: null, readiness: {}, knowledge: [], workshops: [],
    locationVerified: false, city: null, lat: null, lon: null,
  }
  const curriculum = { ...composeWorkshop({
    duration: 60, attendance: brief.attendance, objective: focus, experience: 'first-time', tools: 'Paper and pens; browser if available',
  }), title: focus.replace(/[.!?]+$/, '') || name + ' workshop' }
  return { station: withExpansionWorkshop(station, curriculum.brief.objective, source.name), sourceId: source.id, sourceName: source.name, curriculum,
    outreach: 'Hello ' + station.name + ' student organizers. Would you co-host a hands-on session with ' + source.name +
      '? Proposed goal: ' + focus + ' If it fits your group, reply with a room, date and student contact. Nothing is booked yet.',
    resources: [
      { amount: Math.ceil(brief.attendance / 4), label: 'work tables' },
      { amount: brief.attendance, label: 'participant worksheets' },
      { amount: Math.max(1, Math.ceil(brief.attendance / 12)), label: 'facilitators to recruit' },
    ],
    timeline: ['Confirm a student lead and ask for a room.', 'Rehearse with the host. Share the invitation after approval.', 'Run the workshop, then ask who kept building.'],
    measurement: ['At sign-in: record opt-in attendance.', 'At the close: count first drafts that participants choose to show.', 'At follow-up: ask who revised a draft and record what blocked the rest.'],
  }
}
