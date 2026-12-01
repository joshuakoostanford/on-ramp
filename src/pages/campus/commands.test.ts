import { beforeEach, describe, expect, it } from 'vitest'
import { defaultBrief, composeWorkshop } from '../../engine/workshopComposer'
import { planExpansion } from '../../engine/replication'
import { firstMeeting, outstandingMentorRequests, workshopForCampus } from '../../state/slices/campus'
import { beginStudent, logCheckIn, requestMentor, startMayaRoute } from '../../state/studentActions'
import { useOnRamp } from '../../state/store'
import { appointCampusSuccessor, checkInCampusParticipant, closeCampusWorkshop, openCampusWorkshop, regenerateCampusDraft, saveCampusDraft, transferCampusItem, undoCampusDraftGeneration } from './commands'
import { demoHandoff } from './demo'
import { demoGiveForward } from '../student/build/demo'
import { logFirstMeeting } from './commands'
import { handoverKit, ticketNumber, workshopKit } from './Exports'

const state = useOnRamp.getState
const foothill = () => state().campuses.find(({ id }) => id === 'foothill')
const maya = () => state().cohort.find(({ id }) => id === 'maya')
const mentorQueue = () => outstandingMentorRequests(state().events, state().student.mentorRequests)

beforeEach(() => state().resetDemo())

it('does not turn a mentor offer into a delivered meeting until the first note is saved', () => {
  demoGiveForward()
  const pair = state().studentMentors[0]
  expect(maya()?.mentorOffered).toBe(true)
  expect(maya()?.mentorDelivered).not.toBe(true)
  expect(firstMeeting(state().events, pair.id)).toBeNull()
  expect(logFirstMeeting('other-campus', 'Tested the first screen.')).toBe(false)
  expect(logFirstMeeting(pair.id, ' ')).toBe(false)
  state().advance(1)
  expect(logFirstMeeting(pair.id, 'Tested the first screen.')).toBe(true)
  expect(maya()).toMatchObject({ mentorDelivered: true, stage: 'mentoring' })
  expect(logFirstMeeting(pair.id, 'Duplicate record.')).toBe(false)
  expect(firstMeeting(state().events, pair.id)).toEqual({ day: 1, note: 'Tested the first screen.' })
})

describe('shared campus custody', () => {
  it('keeps a new mentor offer separate from the same pair’s previous meeting', () => {
    expect(demoGiveForward()).toBe(true)
    const first = state().studentMentors[0]
    expect(logFirstMeeting(first.id, 'Tested the first screen.')).toBe(true)
    startMayaRoute()
    expect(demoGiveForward()).toBe(true)
    const [prior, next] = state().studentMentors
    expect(prior).toEqual(first)
    expect(next.id).not.toBe(prior.id)
    expect(state().student.studio?.handoff?.assignmentId).toBe(next.id)
    expect(firstMeeting(state().events, next.id)).toBeNull()
    expect(logFirstMeeting(next.id, 'Reviewed the second project.')).toBe(true)
    expect(firstMeeting(state().events, first.id)?.note).toBe('Tested the first screen.')
  })

  it('sets day-zero leadership and responds to the clock in Student Studio', () => {
    expect(foothill()).toMatchObject({ leader: 'Avery Chen', leaderProvenance: 'synthetic', custody: { readiness: { score: 100 } } })
    state().advance(273, 'student')
    expect(foothill()).toMatchObject({ leader: null, leaderProvenance: null, custody: { readiness: { score: 0 } } })
    expect(foothill()?.workshops[0].host).toBe('Weng Han Fong')
    expect(appointCampusSuccessor('unknown', 'Riley Santos')).toBe(false)
    expect(transferCampusItem('foothill')).toBe(false)
  })

  it('uses the same completed custody in shared state and the handover ticket', () => {
    state().advance(273, 'student')
    expect(appointCampusSuccessor('foothill', 'Riley Santos')).toBe(true)
    const transfer = handoverKit('foothill', state())
    expect(transfer).toContain('Lead: Avery Chen (graduated)')
    expect(transfer).toContain('Successor: Riley Santos')
    for (const score of [25, 38, 63, 100]) {
      expect(transferCampusItem('foothill')).toBe(true)
      expect(foothill()?.custody?.readiness.score).toBe(score)
    }
    const saved = JSON.parse(state().exportState())
    expect(saved.campuses.find(({ id }: { id: string }) => id === 'foothill')).toMatchObject({
      leader: 'Riley Santos', leaderProvenance: 'synthetic', custody: { readiness: { score: 100 } },
    })
    useOnRamp.setState(saved)
    const ticket = handoverKit('foothill', state())
    expect(ticket).toContain('Active lead: Riley Santos')
    expect(ticket).toMatch(/Previous lead: Avery Chen.*?synthetic/)
    expect(ticket).not.toContain('Successor: Riley Santos')
    expect(ticket).toContain('100/100 readiness')
    expect(ticket).toContain('Accepted · Day 273')
    expect(ticket).toContain('Hosted by Weng Han Fong')
    expect(handoverKit('unknown', state())).toBeNull()
  })
})

describe('local workshop roster', () => {
  it('checks in a registered identity once, retains it across rooms, and allows a separate person with the same name', () => {
    const program = composeWorkshop(defaultBrief)
    const headcount = state().cohort.length
    expect(checkInCampusParticipant('Sam', 'sam')).toBeNull()
    expect(openCampusWorkshop('foothill', program, 'room-a')).toBe(true)
    expect(checkInCampusParticipant(' sam ', 'sam')).toBe('sam')
    expect(checkInCampusParticipant('Sam', 'sam')).toBe('sam')
    expect(state().campusLive?.participants).toHaveLength(1)
    expect(state().cohort).toHaveLength(headcount)
    expect(state().cohort.find(({ id }) => id === 'sam')).toMatchObject({ stage: 'attended', attendance: ['room-a'] })
    expect(openCampusWorkshop('foothill', program, 'room-b')).toBe(true)
    expect(checkInCampusParticipant('Sam', 'sam')).toBe('sam')
    expect(state().cohort.find(({ id }) => id === 'sam')?.attendance).toEqual(['room-a', 'room-b'])
    expect(checkInCampusParticipant('Sam')).not.toBe('sam')
    expect(state().cohort).toHaveLength(headcount + 1)
    expect(state().cohort.filter(({ name }) => name === 'Sam')).toHaveLength(2)
  })

  it('rejects invalid identities, empty names and closed room entries', () => {
    const program = composeWorkshop(defaultBrief)
    expect(openCampusWorkshop('unknown', program, 'bad')).toBe(false)
    expect(openCampusWorkshop('menlo', { ...program, modules: [] }, 'bad')).toBe(false)
    openCampusWorkshop('menlo', program, 'room')
    expect(checkInCampusParticipant('Sam', 'sam')).toBeNull()
    expect(checkInCampusParticipant('  ')).toBeNull()
    const session = state().campusLive!
    useOnRamp.setState({ campusLive: { ...session, closed: true } })
    expect(checkInCampusParticipant('Lee', 'lee')).toBeNull()
  })
})

describe('saved workshop and station curricula', () => {
  it('archives the exact previous room and closes it explicitly before switching the new host', () => {
    const original = composeWorkshop({ ...defaultBrief, objective: 'Build a bike checkout' })
    const next = composeWorkshop({ ...defaultBrief, experience: 'returning' })
    expect(closeCampusWorkshop('early')).toBe(false)
    expect(openCampusWorkshop('foothill', original, 'old-room')).toBe(true)
    expect(checkInCampusParticipant('Sam', 'sam')).toBe('sam')
    saveCampusDraft(next, 'campus.workshop.composed', 'brief', null)
    expect(state().campusLive?.program).toBe(original)
    expect(openCampusWorkshop('menlo', next, 'new-room')).toBe(true)
    expect(state().campusLive).toMatchObject({ campusId: 'menlo', program: next, participants: [] })
    expect(state().campusLiveHistory).toMatchObject([{ campusId: 'foothill', closed: true, program: original, participants: [{ id: 'sam' }] }])
    expect(state().events.slice(-2)).toMatchObject([
      { type: 'campus.live.closed', payload: { sessionId: 'old-room', reason: 'replaced' } },
      { type: 'campus.live.opened', payload: { sessionId: 'new-room', campusId: 'menlo' } },
    ])
    expect(closeCampusWorkshop('early')).toBe(true)
    expect(closeCampusWorkshop('early')).toBe(false)
  })

  it('selects, loads and updates just the named station’s program', () => {
    const initial = state()
    const brief = { sourceId: 'menlo', attendance: 20, target: 'Harbor', focus: 'Draft a repair intake form.' }
    const harbor = planExpansion(initial.campuses, brief)!
    const deAnza = planExpansion(initial.campuses, { ...brief, target: 'De Anza College', focus: 'Rehearse an interview.' })!
    useOnRamp.setState({ campuses: [...initial.campuses.filter(({ id }) => id !== deAnza.station.id), harbor.station, deAnza.station],
      campusExpansions: [harbor, deAnza] })
    const main = regenerateCampusDraft({ ...defaultBrief, duration: 75 }, null)
    const updated = regenerateCampusDraft({ ...harbor.curriculum.brief, objective: 'Test a repair intake form.' }, harbor.station.id)
    const saved = JSON.parse(state().exportState())
    expect(workshopForCampus(harbor.station.id, initial.campusProgram, saved.campusExpansions)).toEqual(updated)
    expect(workshopForCampus(deAnza.station.id, initial.campusProgram, saved.campusExpansions)).toEqual(deAnza.curriculum)
    expect(workshopForCampus('menlo', initial.campusProgram, saved.campusExpansions)).toBe(initial.campusProgram)
    expect(state().campuses.find(({ id }) => id === harbor.station.id)?.workshops[0].title).toBe('Test a repair intake form workshop')
    expect(saved.campusProgram).toEqual(main)
    expect(undoCampusDraftGeneration(harbor.station.id)).toEqual(harbor.curriculum)
    expect(state().campusProgram).toEqual(main)
    expect(undoCampusDraftGeneration(null)).toEqual(initial.campusProgram)
  })
})

describe('shared student evidence', () => {
  it('keeps a blocker check-in at Attended and preserves a mentor request when routes switch', () => {
    const note = 'I still cannot get started, and have made nothing yet.'
    const profile = state().student.profile
    state().advance(1, 'student')
    logCheckIn(1, note)
    expect(maya()).toMatchObject({ stage: 'attended', checkIn: { note } })
    expect(mentorQueue()).toEqual([])
    requestMentor('Help me pick a first step.')
    expect(mentorQueue()).toMatchObject([{ studentId: 'maya', campusId: 'foothill' }])
    startMayaRoute()
    expect(state().student.mentorRequests).toHaveLength(0)
    expect(mentorQueue()).toMatchObject([{ studentId: 'maya', campusId: 'foothill' }])
    beginStudent({ ...profile, id: 'lee', name: 'Lee', campusId: 'menlo' })
    requestMentor('Help me plan a test.')
    expect(mentorQueue()).toMatchObject([{ studentId: 'maya', campusId: 'foothill' }, { studentId: 'lee', campusId: 'menlo' }])
    expect(maya()).toMatchObject({ stage: 'attended', checkIn: { note } })
  })

  it('keeps explicit milestone and mentoring events with their own student and campus', () => {
    const { emit } = state()
    const identity = { studentId: 'sam', campusId: 'foothill' }
    const sam = () => state().cohort.find(({ id }) => id === 'sam')
    emit('student.mentor.joined', 'student', identity)
    expect(sam()?.stage).toBe('registered')
    emit('student.milestone.completed', 'student', { ...identity, phase: 'Prototype' })
    expect(sam()?.stage).toBe('first-project')
    expect(maya()?.stage).toBe('attended')
    emit('student.mentor.joined', 'student', identity)
    expect(sam()?.stage).toBe('first-project')
    emit('student.milestone.completed', 'student', { ...identity, phase: 'Validate' })
    emit('student.mentor.joined', 'student', { ...identity, role: 'Peer mentor' })
    expect(sam()).toMatchObject({ stage: 'validated', mentorOffered: true })
    emit('student.mentor.delivered', 'campus', identity)
    emit('student.mentor.delivered', 'student', { ...identity, campusId: 'menlo' })
    expect(sam()?.stage).toBe('validated')
    emit('student.mentor.delivered', 'student', identity)
    expect(sam()?.stage).toBe('mentoring')
  })
})

it('undoes one regeneration and restores all facilitator edits', () => {
  expect(undoCampusDraftGeneration(null)).toBeUndefined()
  const program = regenerateCampusDraft({ ...defaultBrief, duration: 75 }, null)
  const edited = { ...program, title: 'Bike checkout', followUp: 'Return with a paper draft.',
    modules: [{ ...program.modules[0], minutes: 1 }, ...program.modules.slice(1)] }
  saveCampusDraft(edited, 'campus.workshop.edited', 'test', null)
  regenerateCampusDraft(edited.brief, null)
  regenerateCampusDraft(edited.brief, null)
  expect(state().campusProgram).toEqual(program)
  expect(undoCampusDraftGeneration(null)).toEqual(edited)
  expect(state().campusProgram).toEqual(edited)
  expect(undoCampusDraftGeneration(null)).toBeUndefined()
})

it('includes real sheets, raw print CSS and legible content IDs in standalone exports', () => {
  const program = composeWorkshop({ ...defaultBrief, objective: 'Conduct a user interview without a device' })
  const html = workshopKit(program, 17)
  for (const content of ['Participant worksheet', 'Record observations', 'Feedback sheet', 'Follow-up sheet', "content:''", 'border-right:2px dashed']) {
    expect(html).toContain(content)
  }
  expect(html).toMatch(/WK-[A-Z0-9]{7} \/ Day 17/)
  expect(workshopKit(program, 17)).toBe(html)
  expect(ticketNumber('WK', 17, { ...program, title: 'New title' })).not.toBe(ticketNumber('WK', 17, program))
  expect(ticketNumber('WK', 17, { b: 2, a: 1 })).toBe(ticketNumber('WK', 17, { a: 1, b: 2 }))
  expect(handoverKit('menlo', state())).toMatch(/TX-[A-Z0-9]{7} \/ Day 0/)
  expect(handoverKit('menlo', state())).not.toBe(handoverKit('foothill', state()))
  expect(handoverKit('unknown', state())).toBeNull()
})

it('stages one successor-led Foothill workshop and leaves accepted receipts on retry', () => {
  demoHandoff()
  const first = state().exportState()
  expect(foothill()).toMatchObject({ leader: 'Jordan Patel', custody: { readiness: { score: 100 } } })
  expect(foothill()?.custody?.items.every(({ accepted, acceptedDay }) => accepted && acceptedDay === 273)).toBe(true)
  expect(state().campusLive).toMatchObject({
    campusId: 'foothill', host: { name: 'Jordan Patel', provenance: 'synthetic' }, closed: false,
  })
  demoHandoff()
  expect(state().exportState()).toBe(first)
})
