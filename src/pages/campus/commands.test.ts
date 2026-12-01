import { beforeEach, describe, expect, it } from 'vitest'
import { defaultBrief, composeWorkshop } from '../../engine/workshopComposer'
import { planExpansion } from '../../engine/replication'
import { outstandingMentorRequests, workshopForCampus } from '../../state/slices/campus'
import { beginStudent, logCheckIn, requestMentor, startMayaRoute } from '../../state/studentActions'
import { useOnRamp } from '../../state/store'
import { appointCampusSuccessor, checkInCampusParticipant, closeCampusWorkshop, loadExpansionDraft, openCampusWorkshop, saveCampusDraft, transferCampusItem } from './commands'
import { demoHandoff } from './demo'
import { handoverKit } from './Exports'

const state = useOnRamp.getState
const foothill = () => state().campuses.find(({ id }) => id === 'foothill')
const maya = () => state().cohort.find(({ id }) => id === 'maya')
const mentorQueue = () => outstandingMentorRequests(state().events, state().student.mentorRequests)

beforeEach(() => state().resetDemo())

describe('shared campus custody', () => {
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
    expect(loadExpansionDraft('missing')).toBe(false)
    expect(loadExpansionDraft(harbor.station.id)).toBe(true)
    expect(state().campusProgram).toBe(harbor.curriculum)
    const updated = composeWorkshop({ ...state().campusProgram.brief, objective: 'Test a repair intake form.' })
    saveCampusDraft(updated, 'campus.workshop.composed', 'brief', harbor.station.id)
    const saved = JSON.parse(state().exportState())
    expect(workshopForCampus(harbor.station.id, initial.campusProgram, saved.campusExpansions)).toEqual(updated)
    expect(workshopForCampus(deAnza.station.id, initial.campusProgram, saved.campusExpansions)).toEqual(deAnza.curriculum)
    expect(workshopForCampus('menlo', initial.campusProgram, saved.campusExpansions)).toBe(initial.campusProgram)
    expect(state().campuses.find(({ id }) => id === harbor.station.id)?.workshops[0].title).toBe('Test a repair intake form workshop')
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
    expect(sam()?.stage).toBe('mentoring')
  })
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
