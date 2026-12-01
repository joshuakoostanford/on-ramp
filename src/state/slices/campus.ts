import { seed } from '../../data/seed'
import type { CohortStage } from '../../data/seed'
import type { MentorRequest, StudentBlocker } from '../../data/student'
import { composeWorkshop, defaultBrief } from '../../engine/workshopComposer'
import type { WorkshopProgram } from '../../engine/workshopComposer'
import { effectiveCustody } from '../../engine/succession'
import type { Succession } from '../../engine/succession'
import { withExpansionWorkshop } from '../../engine/replication'
import type { ExpansionPlan, ExpansionStation } from '../../engine/replication'
import type { AppEvent } from '../store'

export type LiveParticipant = { id: string; name: string; completed: string[]; project: string; nextStep: string }
export type LiveSession = {
  id?: string
  campusId: string
  host?: { name: string; provenance: 'synthetic' }
  program: WorkshopProgram
  index: number
  remaining: number
  startedAt: number | null
  closed: boolean
  participants: LiveParticipant[]
}

export type CampusSlice = {
  campuses: CampusRecord[]
  cohort: CohortMember[]
  campusCohortMove: CohortMove | null
  campusProgram: WorkshopProgram
  campusDraftUndo: Record<string, WorkshopProgram>
  campusLive: LiveSession | null
  campusLiveHistory: LiveSession[]
  campusHandoffs: Record<string, Succession>
  campusExpansions: ExpansionPlan[]
}

type CampusRecord = ExpansionStation & {
  leaderProvenance?: 'synthetic' | null
  custody?: ReturnType<typeof effectiveCustody>
}

export type CohortMember = typeof seed.cohort[number] & {
  attendance?: string[]
  prototypeDay?: number
  mentorOffered?: boolean
  mentorDelivered?: boolean
  blockers?: StudentBlocker[]
  checkIn?: { day: number; note: string }
}

export type CohortMove = { id: string; name: string; campusId: string; from: CohortStage; to: CohortStage }

export function lastCohortMove(before: CohortMember[], after: CohortMember[], eventId: string): CohortMove | null {
  const stages = new Map(before.map((row) => [JSON.stringify([row.campusId, row.id]), row.stage]))
  let move = null
  for (const row of after) {
    const identity = JSON.stringify([row.campusId, row.id])
    const from = stages.get(identity)
    if (from && from !== row.stage) move = { id: eventId + identity, name: row.name, campusId: row.campusId, from, to: row.stage }
  }
  return move
}

export function syncCampusRecords(campuses: CampusRecord[], handoffs: CampusSlice['campusHandoffs'], day: number, plans: ExpansionPlan[] = []) {
  let changed = false
  const next = campuses.map((campus) => {
    const handoff = handoffs[campus.id]
    if (!handoff) {
      const plan = plans.find(({ station }) => station.id === campus.id)
      const updated = plan ? withExpansionWorkshop(campus, plan.curriculum.brief.objective, plan.sourceName) : campus
      changed ||= updated !== campus
      return updated
    }
    const custody = effectiveCustody(handoff, day)
    const current = {
      leader: custody.lead?.name ?? null,
      leaderProvenance: custody.lead?.provenance ?? null,
      successor: custody.incoming?.name ?? null,
      readiness: Object.fromEntries(custody.readiness.components.map(({ title, value }) => [title.toLowerCase(), value])),
      knowledge: custody.items.filter(({ owner }) => owner).map(({ id, title, text }) => ({ id, title, text })),
      custody,
    }
    if (Object.entries(current).every(([key, value]) => JSON.stringify(value) === JSON.stringify(campus[key as keyof CampusRecord]))) return campus
    changed = true
    return { ...campus, ...current }
  })
  return changed ? next : campuses
}

function exampleHandoff(lead: string, candidates: string[], room: string): Succession {
  return { lead, candidates, graduateDay: 273, successor: null, received: [], items: [
    { id: 'run-sheet', title: 'Facilitator run sheet', category: 'Knowledge',
      text: 'Open with a paper example. Pair builders before they open a tool. Leave time for a partner test.' },
    { id: 'access', title: 'Room and access check', category: 'Responsibility',
      text: 'Confirm room layout and accessibility with the venue. Bring paper for anyone without a device.' },
    { id: 'intro', title: 'Student club introduction', category: 'Relationship',
      text: 'Ask ' + room + ' organizers who can receive an introduction. Do not assume the room or date is confirmed.' },
    { id: 'follow-up', title: 'Participant follow-up', category: 'Responsibility',
      text: 'Send next steps only to participants who opted in. Note common blockers for the next facilitator.' },
  ] }
}

export const createCampusSlice = (): CampusSlice => {
  const campusHandoffs = {
    foothill: exampleHandoff('Avery Chen', ['Jordan Patel', 'Riley Santos'], 'Startup Club'),
    menlo: exampleHandoff('Casey Flores', ['Sasha Kim', 'Remy Singh'], 'International Business Club'),
  }
  return {
    campuses: syncCampusRecords(structuredClone(seed.campuses), campusHandoffs, seed.clock.simDay),
    cohort: structuredClone(seed.cohort),
    campusCohortMove: null,
    campusProgram: composeWorkshop(defaultBrief),
    campusDraftUndo: {},
    campusLive: null,
    campusLiveHistory: [],
    campusHandoffs,
    campusExpansions: [],
  }
}

export const cohortStages: { id: CohortStage; label: string; prompt: string }[] = [
  { id: 'registered', label: 'Registered', prompt: 'Send a room, a time and a paper-first option before the workshop.' },
  { id: 'attended', label: 'Attended', prompt: 'Leave time for everyone to make a rough version before they leave.' },
  { id: 'first-project', label: 'First project', prompt: 'Ask each maker to schedule a short return session.' },
  { id: 'continued', label: 'Continued', prompt: 'Pair returning makers with someone outside their team for a test.' },
  { id: 'validated', label: 'Validated', prompt: 'Offer an opt-in introduction to a first-time builder.' },
  { id: 'mentoring', label: 'Mentoring', prompt: 'Share a short facilitator brief before the next session.' },
]

function sameMember(a: { id: string; campusId: string }, b: { id: string; campusId: string }) {
  return a.id === b.id && a.campusId === b.campusId
}

function laterStage(a: CohortStage, b: CohortStage) {
  return cohortStages.findIndex(({ id }) => id === a) > cohortStages.findIndex(({ id }) => id === b) ? a : b
}

export function withoutUnverifiedMentoring(cohort: CohortMember[]): CohortMember[] {
  if (!cohort.some((row) => row.stage === 'mentoring' && !row.mentorDelivered)) return cohort
  return cohort.map((row) => row.stage === 'mentoring' && !row.mentorDelivered
    ? { ...row, stage: 'validated', mentorOffered: true } : row)
}

function saveMember(cohort: CohortMember[], next: CohortMember) {
  const current = cohort.find((row) => sameMember(row, next))
  if (current && JSON.stringify(current) === JSON.stringify(next)) return cohort
  return current ? cohort.map((row) => row === current ? next : row) : [...cohort, next]
}

export function cohortSnapshot(cohort: CohortMember[], student: typeof seed.student, returningDay?: number) {
  const { profile, routeProgress: { completed } } = student
  const current = cohort.find((row) => sameMember(row, profile))
  const checkIn = student.checkIns.reduce<CohortMember['checkIn']>((latest, entry) =>
    !latest || entry.day >= latest.day ? { day: entry.day, note: entry.note } : latest, current?.checkIn)
  if (!current && !completed.Prototype && !checkIn && !student.mentorRequests.length &&
    !student.blockers.length && profile.provenance !== 'synthetic') return cohort
  const prototypeDay = current?.prototypeDay ?? completed.Prototype?.day
  const returned = prototypeDay !== undefined && Math.max(checkIn?.day ?? -1, returningDay ?? -1) > prototypeDay
  const stage = prototypeDay === undefined ? 'registered'
    : student.validation.length || completed.Validate ? 'validated'
    : returned ? 'continued' : 'first-project'
  return saveMember(cohort, {
    ...current, id: profile.id, campusId: profile.campusId, name: profile.name, provenance: 'synthetic',
    stage: laterStage(current?.stage ?? 'registered', stage), prototypeDay, checkIn, blockers: student.blockers,
  })
}

function recordPayload(payload: AppEvent['payload']) {
  return payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : null
}

export function applyCohortEvent(cohort: CohortMember[], event: AppEvent, active: typeof seed.student) {
  const payload = recordPayload(event.payload)
  if (event.source !== 'student' || typeof payload?.studentId !== 'string' || typeof payload.campusId !== 'string') return cohort
  const key = { id: payload.studentId, campusId: payload.campusId }
  const current = cohort.find((row) => sameMember(row, key))
  const name = current?.name ?? (sameMember(key, active.profile) ? active.profile.name :
    typeof payload.studentName === 'string' ? payload.studentName : 'Student')
  if (event.type === 'student.milestone.completed' && payload.phase === 'Prototype') {
    return saveMember(cohort, { ...current, ...key, name, provenance: 'synthetic',
      stage: laterStage(current?.stage ?? 'registered', 'first-project'), prototypeDay: current?.prototypeDay ?? event.t })
  }
  if (!current) return cohort
  if (event.type === 'student.mentor.delivered' || (event.type === 'student.mentor.joined' && payload.delivered === true)) {
    return saveMember(cohort, { ...current, stage: 'mentoring', mentorDelivered: true })
  }
  if (event.type === 'student.mentor.offered' || (event.type === 'student.mentor.joined' && typeof payload.role === 'string' && payload.role.trim())) {
    return saveMember(cohort, { ...current, mentorOffered: true })
  }
  if (current.prototypeDay === undefined) return cohort
  if (event.type === 'student.milestone.completed' && payload.phase === 'Validate') {
    return saveMember(cohort, { ...current, stage: laterStage(current.stage, 'validated') })
  }
  return cohort
}

export function outstandingMentorRequests(events: AppEvent[], local: MentorRequest[]) {
  const requests = new Map<string, MentorRequest>()
  const key = (studentId: string, campusId: string) => JSON.stringify([studentId, campusId])
  function record(request: MentorRequest) {
    const pair = key(request.studentId, request.campusId)
    if (request.status === 'matched') requests.delete(pair)
    else requests.set(pair, request)
  }
  for (const { type, source, payload } of events) {
    if (source !== 'student' || type !== 'student.mentor.requested') continue
    const request = recordPayload(payload)
    if (typeof request?.id !== 'string' || typeof request.studentId !== 'string' || typeof request.campusId !== 'string' ||
      typeof request.note !== 'string' || typeof request.day !== 'number') continue
    record({ id: request.id, studentId: request.studentId, campusId: request.campusId, note: request.note, day: request.day, status: 'requested' })
  }
  local.forEach(record)
  return [...requests.values()]
}

export function rosterMatches(cohort: CohortMember[], campusId: string, name: string) {
  return cohort.filter((row) => row.campusId === campusId && row.name.trim().toLowerCase() === name.trim().toLowerCase())
}

export function recordAttendance(cohort: CohortMember[], session: LiveSession, name: string, newId: string, rosterId?: string) {
  if (!session.id || session.closed || !name.trim()) return null
  const member = rosterId ? rosterMatches(cohort, session.campusId, name).find(({ id }) => id === rosterId) : undefined
  if (rosterId && !member) return null
  const id = member?.id ?? newId
  const existing = session.participants.find((row) => row.id === id)
  const participant = existing ?? { id, name: member?.name ?? name.trim(), completed: [], project: '', nextStep: '' }
  const attendance = member?.attendance ?? []
  const updated = attendance.includes(session.id) ? attendance : [...attendance, session.id]
  return {
    participant,
    participants: existing ? session.participants : [...session.participants, participant],
    cohort: saveMember(cohort, { ...member, id, campusId: session.campusId, name: participant.name,
      stage: laterStage(member?.stage ?? 'registered', 'attended'), provenance: 'synthetic', attendance: updated }),
  }
}

export function remainingWorkshopSeconds(session: LiveSession, now: number) {
  if (session.startedAt === null) return session.remaining
  return Math.max(0, session.remaining - Math.floor(Math.max(0, now - session.startedAt) / 1000))
}

export function workshopForCampus(campusId: string, draft: WorkshopProgram, plans: ExpansionPlan[]) {
  return plans.find(({ station }) => station.id === campusId)?.curriculum ?? draft
}
