import { assignSuccessor, effectiveCustody, transferNext } from '../../engine/succession'
import type { Succession } from '../../engine/succession'
import { withExpansionWorkshop } from '../../engine/replication'
import type { WorkshopProgram } from '../../engine/workshopComposer'
import { applyCohortEvent, cohortSnapshot, recordAttendance, remainingWorkshopSeconds, syncCampusRecords } from '../../state/slices/campus'
import { useOnRamp } from '../../state/store'

function syncCampus() {
  const { campuses, campusHandoffs, clock, campusExpansions } = useOnRamp.getState()
  const next = syncCampusRecords(campuses, campusHandoffs, clock.simDay, campusExpansions)
  if (next !== campuses) useOnRamp.setState({ campuses: next })
}

function syncCohort(eventStart: number) {
  const { cohort, student, events } = useOnRamp.getState()
  const recent = events.slice(eventStart)
  const next = recent.reduce((rows, event) => applyCohortEvent(rows, event, student), cohort)
  const latest = recent.at(-1)
  const payload = latest?.payload
  const eventIdentity = payload && typeof payload === 'object' && !Array.isArray(payload) ? payload : null
  const active = student.profile
  const forActive = (!eventIdentity?.studentId || eventIdentity.studentId === active.id) &&
    (!eventIdentity?.campusId || eventIdentity.campusId === active.campusId)
  const returningDay = latest?.source === 'student' && forActive &&
    ['student.step.logged', 'student.milestone.completed'].includes(latest.type) ? latest.t : undefined
  const projected = cohortSnapshot(next, student, returningDay)
  if (projected !== cohort) useOnRamp.setState({ cohort: projected })
}

// The Campus entry is imported by the app shell, so this also runs while another studio is open.
useOnRamp.subscribe((state, previous) => {
  if (state.clock.simDay !== previous.clock.simDay || state.campusHandoffs !== previous.campusHandoffs ||
    state.campuses !== previous.campuses || state.campusExpansions !== previous.campusExpansions) syncCampus()
  if (state.student !== previous.student || state.events !== previous.events) {
    const appended = previous.events.length > 0 && state.events[previous.events.length - 1] === previous.events.at(-1)
    syncCohort(appended ? previous.events.length : 0)
  }
})
syncCampus()
syncCohort(0)

function updateHandoff(campusId: string, type: string, update: (handoff: Succession, day: number) => Succession) {
  const { campusHandoffs, clock, commit } = useOnRamp.getState()
  const handoff = campusHandoffs[campusId]
  if (!handoff) return false
  const day = clock.simDay
  const next = update(handoff, day)
  if (next === handoff) return false
  const item = next.received.length > handoff.received.length ? next.received.at(-1) ?? null : null
  const custody = effectiveCustody(next, day)
  const handoffs = { ...campusHandoffs, [campusId]: next }
  commit(type, 'campus', { campusId, successor: next.successor, item, continues: custody.phase === 'continued' },
    ({ campuses }) => ({ campusHandoffs: handoffs, campuses: syncCampusRecords(campuses, handoffs, day) }))
  return true
}

export function appointCampusSuccessor(campusId: string, successor: string) {
  return updateHandoff(campusId, 'campus.handoff.successor.assigned', (handoff, day) => assignSuccessor(handoff, day, successor))
}

export function transferCampusItem(campusId: string) {
  return updateHandoff(campusId, 'campus.handoff.item.transferred', transferNext)
}

export function advanceCampusCalendar(campusId: string, day: number) {
  const { clock, campusHandoffs, commit } = useOnRamp.getState()
  const handoff = campusHandoffs[campusId]
  const days = day - clock.simDay
  if (!handoff || !Number.isSafeInteger(day) || days <= 0) return
  const graduated = clock.simDay < handoff.graduateDay && day >= handoff.graduateDay
  commit('clock.advanced', 'campus', { days, campusId, graduated }, ({ campuses }) => ({
    clock: { ...clock, simDay: day }, campuses: syncCampusRecords(campuses, campusHandoffs, day),
  }))
}

export function openCampusWorkshop(campusId: string, program: WorkshopProgram, id: string = crypto.randomUUID()) {
  const { campuses, campusLive, commit } = useOnRamp.getState()
  const campus = campuses.find((row) => row.id === campusId)
  if (!campus || !program.modules.length || campusLive?.id === id) return false
  if (campusLive && !campusLive.closed) closeCampusWorkshop('replaced')
  const host = campus.custody?.lead ?? undefined
  commit('campus.live.opened', 'campus', { campusId, title: program.title, sessionId: id, host: host ?? null }, (state) => ({
    campusLive: { id, campusId, host, program, index: 0, remaining: program.modules[0].minutes * 60, startedAt: null, closed: false, participants: [] },
    campusLiveHistory: state.campusLive ? [...state.campusLiveHistory, state.campusLive] : state.campusLiveHistory,
  }))
  return true
}

export function closeCampusWorkshop(reason: 'finished' | 'early' | 'replaced') {
  const { campusLive, commit } = useOnRamp.getState()
  if (!campusLive || campusLive.closed) return false
  const remaining = remainingWorkshopSeconds(campusLive, Date.now())
  commit('campus.live.closed', 'campus', { campusId: campusLive.campusId, sessionId: campusLive.id ?? null,
    stop: campusLive.program.modules[campusLive.index].id, reason }, () => ({
    campusLive: { ...campusLive, closed: true, startedAt: null, remaining },
  }))
  return true
}

export function checkInCampusParticipant(name: string, rosterId?: string) {
  const { campusLive, cohort, commit } = useOnRamp.getState()
  if (!campusLive) return null
  const sessionId = campusLive.id ?? crypto.randomUUID()
  const session = { ...campusLive, id: sessionId }
  const result = recordAttendance(cohort, session, name, rosterId ?? crypto.randomUUID(), rosterId)
  if (!result) return null
  if (result.cohort !== cohort || result.participants !== campusLive.participants) {
    commit('campus.live.joined', 'campus', { campusId: session.campusId, participantId: result.participant.id, sessionId },
      () => ({ campusLive: { ...session, participants: result.participants }, cohort: result.cohort }))
  }
  return result.participant.id
}

export function loadExpansionDraft(campusId: string) {
  const { campusExpansions, commit } = useOnRamp.getState()
  const plan = campusExpansions.find(({ station }) => station.id === campusId)
  if (!plan) return false
  commit('campus.replication.curriculum.loaded', 'campus', { campusId }, () => ({ campusProgram: plan.curriculum }))
  return true
}

export function saveCampusDraft(program: WorkshopProgram, type: string, field: string, campusId: string | null) {
  useOnRamp.getState().commit(type, 'campus', { field, campusId }, ({ campusExpansions }) => ({
    campusProgram: program,
    campusExpansions: campusId ? campusExpansions.map((plan) => plan.station.id === campusId
      ? { ...plan, curriculum: program, station: withExpansionWorkshop(plan.station, program.brief.objective, plan.sourceName) }
      : plan) : campusExpansions,
  }))
}
