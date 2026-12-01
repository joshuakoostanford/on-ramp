import { describe, expect, it } from 'vitest'
import { financialBaseline } from '../data/financials'
import { campusSeed } from '../data/seed'
import { demoFuture } from '../pages/simulator/demo'
import { simulatorActions, simulatorBudget, simulatorCampusSignals } from '../state/slices/simulator'
import { useOnRamp } from '../state/store'
import {
  academicDate, campusInputs, continuityVerdict, horizons, MAX_MONTH, resolveAssumptions,
  simulateWorld, teamDepartures,
} from './simulator'
import type { AssumptionOverrides, Intervention, SimulationCampus, World } from './simulator'

const main: SimulationCampus = { id: 'local', name: 'Local College', active: true, readiness: null, hasSuccessor: false, knowledge: 0 }
const candidate: SimulationCampus = { ...main, id: 'new', name: 'New College', active: false }
const common = {
  openingRate: 0, seats: 10, attendance: 100, firstProject: 100, startingMentors: 1, mentorCapacity: 10, mentorDeparture: 0,
  summer: 0, onRamp: { followUp: 100, repeat: 100, mentorConversion: 100, documentation: 100, retention: 100, readiness: 100, reuse: 0 },
} satisfies AssumptionOverrides
const run = (changes: AssumptionOverrides = {}, levers: Intervention[] = [], inputs = [main, candidate], world: World = 'onRamp') =>
  simulateWorld(inputs, resolveAssumptions({ ...common, ...changes }), world, levers)

it('carries an active sponsor withdrawal into both cash ledgers without spending software credits', () => {
  const finance = useOnRamp.getState().finance
  const base = resolveAssumptions({}, simulatorBudget({ ...finance, shocks: {} }))
  const lost = resolveAssumptions({}, simulatorBudget({ ...finance, shocks: { sponsor: 1 } }))
  expect(lost.sponsorship).toBe(0)
  expect(lost.credits).toBe(base.credits)
  for (const world of ['baseline', 'onRamp'] as const) {
    const receipts = (budget: typeof base) => simulateWorld([main], budget, world, [])[12].cashReceipts
    expect(receipts(base) - receipts(lost)).toBeCloseTo(base.sponsorship)
  }
})

describe('continuity calendar', () => {
  it('anchors the five horizons and the two graduating classes', () => {
    expect(horizons.map(({ month }) => academicDate(month).date.toISOString().slice(0, 10))).toEqual([
      '2026-11-01', '2026-12-01', '2027-01-01', '2027-09-01', '2029-11-01',
    ])
    expect(academicDate(1).day).toBe(30)
    expect(academicDate(2).term).toBe('Winter')
    const snapshots = run()
    expect(snapshots[7].departed).toEqual(['John Salvi'])
    expect(snapshots[7].teamRemaining).toBe(3)
    expect(snapshots[19].departed).toEqual(['Joshua Koo', 'Callen Bronson', 'Wiley Kendall'])
    expect(snapshots[19].teamRemaining).toBe(0)
    expect(snapshots[19].volunteers).toBeLessThan(snapshots[18].volunteers)
    expect(teamDepartures.map(({ month }) => academicDate(month).date.getUTCMonth())).toEqual([5, 5])
  })
})

describe('continuity simulation', () => {
  it('is deterministic and uses the same draws in both worlds with equal infrastructure', () => {
    const campuses = campusInputs(campusSeed)
    const assumptions = resolveAssumptions({ baseline: common.onRamp, onRamp: common.onRamp })
    const baseline = simulateWorld(campuses, assumptions, 'baseline')
    expect(simulateWorld(campuses, assumptions, 'onRamp')).toEqual(baseline)
    expect(simulateWorld([...campuses].reverse(), assumptions, 'baseline')).toEqual(baseline)
    expect(simulateWorld(campuses, { ...assumptions, seed: 42 }, 'baseline')).not.toEqual(baseline)
  })

  it('uses shared replicated campuses and their local handover inputs at Today', () => {
    const [menlo] = campusSeed.filter(({ id }) => id === 'menlo')
    const campuses = campusInputs([...campusSeed, {
      ...menlo, id: 'replica', name: 'Replica College', status: 'illustrative-new', successor: 'New lead',
      readiness: { knowledge: 20, leadership: 25, responsibility: 25 }, knowledge: [{ id: 'kit', title: 'Run sheet', text: '' }],
    }])
    const replica = run({}, [], campuses)[0].campuses.find(({ id }) => id === 'replica')
    expect(replica).toMatchObject({ name: 'Replica College', open: true, successor: true, readiness: .7, documented: .2, leadership: 'local', host: 'Crystal Romero' })
    expect(campuses.find(({ id }) => id === 'alvin')?.active).toBe(false)
  })

  it('makes workshops, attendance, starts, continuing builders, and trained mentors separate stages', () => {
    const snapshots = run()
    expect(snapshots[0].totals.workshops).toBe(0)
    expect(snapshots[1].flow).toMatchObject({ workshops: 1, attendees: 10, projects: 10, continued: 0, mentorsTrained: 0 })
    expect(snapshots[2].flow).toMatchObject({ continued: 10, mentorsTrained: 10 })
    expect(snapshots[3].mentorSlots).toBe(110)
    expect(run({ firstProject: 0 })[1].flow).toMatchObject({ attendees: 10, projects: 0 })
    expect(run({ attendance: 0 })[1].flow.attendees).toBe(0)
    expect(run({ workshops: 0 })[1].flow.workshops).toBe(0)
    expect(run({ onRamp: { ...common.onRamp, repeat: 0 } })[2].flow.workshops).toBe(0)
    expect(snapshots[9].flow.workshops).toBe(0)
    expect(run({ summer: 100 })[9].flow.workshops).toBe(1)
  })

  it('spends projected cash separately from credits and applies a persistent, targeted sponsor loss', () => {
    expect(resolveAssumptions().sponsorship).toBe(financialBaseline.revenue.corporate)
    expect(resolveAssumptions({}, { ...financialBaseline, slotsPerWorkshop: 9 }).seats).toBe(9)
    const lever: Intervention = { id: 'lost', kind: 'sponsor', value: 5000, month: 2, target: 'onRamp' }
    const base = run()
    const shock = run({}, [lever])
    expect(shock[1]).toEqual(base[1])
    expect(shock[2].cash).toBeCloseTo(base[2].cash - 5000 / 12, 1)
    expect(shock[3].cash).toBeCloseTo(base[3].cash - 10000 / 12, 1)
    expect(shock[3].creditPool).toBe(base[3].creditPool)
    expect(run({}, [lever], [main], 'baseline')).toEqual(run({}, [], [main], 'baseline'))
    expect(run({ credits: 0 })[1]).toMatchObject({ flow: { attendees: 10, projects: 0 }, constraints: { credits: true } })
    expect(run({ grants: 0, sponsorship: 0, donations: 0 })[1]).toMatchObject({ flow: { workshops: 0 }, constraints: { cash: true } })
  })

  it('uses mentor capacity for follow-up and changes capacity or follow-up at the lever date', () => {
    const weak = { startingMentors: 0, onRamp: { ...common.onRamp, followUp: 0 } }
    const follow: Intervention = { id: 'follow', kind: 'followUp', value: 100, month: 2, target: 'both' }
    const mentor: Intervention = { id: 'mentor', kind: 'mentor', value: 1, month: 2, target: 'both' }
    expect(run(weak, [mentor])[2].flow.continued).toBe(0)
    expect(run(weak, [follow])[2].flow.continued).toBeLessThan(10)
    expect(run(weak, [follow, mentor])[2]).toMatchObject({ mentorSlots: 10, flow: { continued: 10 } })
    expect(run({ ...weak, unsupportedFollowUp: 100 }, [follow])[2].flow.continued).toBe(10)
  })

  it('carries documented knowledge across a successful handover and can lose it when retention is low', () => {
    const prepared = run()
    expect(prepared[7].campuses[0]).toMatchObject({ leadership: 'local', documented: 1 })
    const unprepared = { onRamp: { repeat: 100, readiness: 0, documentation: 0, retention: 0 } }
    expect(run(unprepared)[7].campuses[0].leadership).toBe('vacant')
    const qualified: Intervention = { id: 'successor', kind: 'successor', campusId: 'local', month: 7, target: 'both' }
    expect(run(unprepared, [qualified])[7].campuses[0].leadership).toBe('local')
    const repair = { ...qualified, month: 8 }
    expect(run(unprepared, [repair])[8].campuses[0].leadership).toBe('local')
    const lowRetention = { onRamp: { ...common.onRamp, retention: 0, repeat: 0 } }
    expect(run(lowRetention)[7].campuses[0].documented).toBe(0)
    expect(run({}, [], [{ ...main, knowledge: 2 }])[0].campuses[0].documented).toBe(.4)
    expect(run({ notesForKit: 2 }, [], [{ ...main, knowledge: 2 }])[0].campuses[0].documented).toBe(1)
    expect(run({ practice: 100, onRamp: { ...common.onRamp, readiness: 0 } })[1].campuses[0].readiness).toBe(1)
    expect(run({ practice: 0, onRamp: { ...common.onRamp, readiness: 0 } })[1].campuses[0].readiness).toBe(0)
    expect(run({ leadTenure: 1 })[7].campuses[0].graduation).toBe(19)
  })

  it('reuses curriculum to fit volunteer capacity and queues an opening until hours are available', () => {
    const thin = { volunteers: 15, teamHours: 0, onRamp: { ...common.onRamp, reuse: 0 } }
    const preparedCampus = { ...main, knowledge: 5 }
    const kit: Intervention = { id: 'kit', kind: 'curriculum', value: 50, month: 1, target: 'both' }
    expect(run(thin, [], [preparedCampus])[1].flow.workshops).toBe(0)
    expect(run(thin, [kit], [preparedCampus])[1].flow).toMatchObject({ workshops: 1, reused: 1 })
    expect(run(thin, [kit])[1].flow).toMatchObject({ workshops: 1, reused: 1 })
    const order: Intervention = { id: 'open', kind: 'campus', campusId: 'new', month: 1, target: 'both' }
    const capacity: Intervention = { id: 'hours', kind: 'volunteer', value: 100, month: 2, target: 'both' }
    const snapshots = run(thin, [order, capacity])
    expect(snapshots[1].campuses[1]).toMatchObject({ open: false, queued: true })
    expect(snapshots[2].campuses[1]).toMatchObject({ open: true, queued: false })
    expect(run({ openingRate: 100 })[1].campuses[1].open).toBe(true)
    expect(run({ openingRate: 100, volunteers: 30, teamHours: 0 })[1].campuses[1].open).toBe(false)
  })

  it('does not credit independence before departure and can end with no independent On-Ramp service', () => {
    expect(continuityVerdict(run(), 18).headline).toBe('Handover pending')
    expect(continuityVerdict(run(), 19).independent).toContain('Local College')
    const failed = run({ volunteers: 0, teamHours: 0, grants: 0, sponsorship: 0, donations: 0, credits: 0 })
    expect(failed[MAX_MONTH].totals).toMatchObject({ workshops: 0, continued: 0 })
    expect(continuityVerdict(failed, MAX_MONTH)).toMatchObject({
      headline: 'No independent service yet', independent: [],
      interventions: expect.arrayContaining(['Raise volunteer capacity or reuse more curriculum.']),
    })
  })

  it('keeps completed handovers and last delivery after service stops without calling them continuing service', () => {
    const histories = (['baseline', 'onRamp'] as const).map((world) => simulateWorld(
      campusInputs(campusSeed), resolveAssumptions(), world, [
        { id: 'stop', month: 22, kind: 'volunteer', value: 0, target: 'both' },
      ],
    ))
    for (const history of histories) {
      expect(history[MAX_MONTH].totals.workshops).toBe(history[21].totals.workshops)
      const report = continuityVerdict(history, MAX_MONTH)
      expect(report.independent).toEqual([])
      expect(report.campusService.some(({ lastHandover, lastLocalWorkshop }) => lastHandover !== null && lastLocalWorkshop !== null)).toBe(true)
      expect(history[MAX_MONTH].constraints.volunteers).toBe(true)
    }
  })

  it('does not treat conversion of the last pre-departure cohort as independent workshop service', () => {
    const histories = run({ vacantFollowUp: 100, onRamp: { ...common.onRamp, readiness: 0, documentation: 0 } },
      [], [{ ...main, id: 'menlo' }])
    expect(histories[19].flow).toMatchObject({ workshops: 0, mentorsTrained: 10 })
    expect(histories.slice(19).every(({ campuses, flow }) => campuses[0].leadership === 'vacant' && flow.workshops === 0)).toBe(true)
    expect(continuityVerdict(histories, MAX_MONTH)).toMatchObject({ headline: 'No independent service yet', independent: [], mentorsAfterDeparture: 10 })
  })

  it('queues an unstaffed opening after graduation, including automatic openings, and shows how a host takes over', () => {
    const candidateLate = { ...candidate, readiness: 1 }
    const thin = { startingMentors: 0, openingRate: 100, openingHours: 50,
      onRamp: { ...common.onRamp, readiness: 0, documentation: 0, mentorConversion: 0 } }
    const hours = { id: 'hours', month: 22, target: 'both', kind: 'volunteer', value: 100 } as const
    const staffed = { id: 'host', month: 23, target: 'both', kind: 'successor', campusId: 'new' } as const
    const unstaffed = run({ ...thin, volunteers: 0 }, [hours], [main, candidateLate])
    expect(unstaffed[22].campuses[1]).toMatchObject({ queued: true, open: false, limit: 'vacant' })
    expect(unstaffed[MAX_MONTH].campuses[1].lastLocalWorkshop).toBeNull()
    expect(run({ ...thin, volunteers: 0 }, [hours, staffed], [main, candidateLate])[23].campuses[1]).toMatchObject({ open: true, leadership: 'local', staffing: 'Assigned local host' })
    expect(run({ ...thin, volunteers: 0, localHost: 100 }, [hours], [main, candidateLate])[22].campuses[1]).toMatchObject({ open: true, staffing: 'Illustrative local host' })
  })

  it('does not reschedule a graduation when an unstaffed candidate sorts before an active campus', () => {
    const inputs = campusInputs(campusSeed)
    const dates = (value: SimulationCampus[]) => Object.fromEntries(run({}, [], value)[0].campuses
      .filter(({ open }) => open).map(({ id, graduation }) => [id, graduation]))
    expect(dates([{ ...candidate, id: 'aaa' }, ...inputs])).toEqual(dates(inputs))
    expect(dates(inputs)).toMatchObject({ foothill: 7, menlo: 19 })
    expect([1, 2].map((knowledge) => campusInputs([{ ...campusSeed[0], readiness: { knowledge } }])[0].readiness)).toEqual([.01, .02])
  })

  it('reports previous builders lost at follow-up and identifies the first transition that blocked', () => {
    const loss = run({ onRamp: { ...common.onRamp, followUp: 0 } })[2]
    expect(loss).toMatchObject({ returningBuilders: 10, continuationLosses: 10, firstBlock: 'followUp' })
    expect(run({ startingMentors: 0, unsupportedFollowUp: 0 })[2].firstBlock).toBe('mentors')
    expect(run({ volunteers: 0, teamHours: 0 })[1].firstBlock).toBe('volunteers')
    expect(run({ credits: 0 })[1].firstBlock).toBe('credits')
  })

  it('reconciles actual payments with cash receipts, unpaid overhead, and closing cash', () => {
    const failed = run({ grants: 0, sponsorship: 0, donations: 0 })[MAX_MONTH]
    expect(failed).toMatchObject({ cash: 0, cashSpent: 0, overheadPaid: 0, cashReceipts: 0,
      overheadRequired: 10200, overheadUnpaid: 10200, workshopPaid: 0 })
    expect(run({ grants: 0, sponsorship: 0, donations: 0 })[1].firstBlock).toBe('cash')
    const renewed = run({ cashRenewal: 0, creditRenewal: 0, mentorDeparture: 100, workshops: 0 })
    expect(renewed[MAX_MONTH].cashReceipts).toBe(renewed[12].cashReceipts)
    expect(renewed[MAX_MONTH].creditPool).toBe(renewed[12].creditPool)
    expect(renewed[1]).toMatchObject({ mentors: 0, mentorsDeparted: 1 })
    for (const item of run()) {
      expect(item.cashReceipts - item.overheadPaid - item.workshopPaid).toBeCloseTo(item.cash)
      expect(item.overheadRequired - item.overheadPaid).toBeCloseTo(item.overheadUnpaid)
    }
  })

  it('records effective sponsor losses only up to available annual sponsor cash in the targeted world', () => {
    const loss = { kind: 'sponsor', month: MAX_MONTH, target: 'onRamp', value: 50000 } as const
    const shocks = [{ ...loss, id: 'first' }, { ...loss, id: 'second' }]
    expect(run({}, shocks)[MAX_MONTH].sponsorEffects).toEqual([
      { id: 'first', requested: 50000, effective: 5000, remaining: 0 },
      { id: 'second', requested: 50000, effective: 0, remaining: 0 },
    ])
    expect(run({}, shocks, [main], 'baseline')[MAX_MONTH].sponsorEffects).toEqual([])
  })
})

describe('continuity store events', () => {
  it('seeds accepted handovers, first builds and mentors without recounting repeated events', () => {
    const state = useOnRamp.getState()
    state.resetDemo()
    state.emit('campus.handoff.accepted', 'campus', { campusId: 'menlo', successor: 'Local Lead' })
    for (let i = 0; i < 2; i++) {
      state.emit('student.milestone.completed', 'student', { campusId: 'menlo', studentId: 'builder', phase: 'Prototype' })
      state.emit('student.mentor.joined', 'student', { campusId: 'menlo', studentId: 'mentor' })
      state.emit('student.milestone.completed', 'student', { campusId: 'menlo', studentId: 'builder', phase: 'Validate' })
    }
    const signals = simulatorCampusSignals(useOnRamp.getState().events, state.student.profile.id)
    expect(signals).toEqual({ menlo: { acceptedLead: 'Local Lead', firstBuilders: 1, joinedMentors: 1 } })
    const inputs = campusInputs(campusSeed, signals)
    const timeline = run({ workshops: 0 }, [], inputs)
    expect(timeline[0].mentors).toBe(2)
    expect(timeline[0].campuses.find(({ id }) => id === 'menlo')).toMatchObject({ leadership: 'local', lastHandover: 0, host: 'Local Lead' })
    expect(timeline[1].returningBuilders).toBe(1)
    state.resetDemo()
  })

  it('uses the timeline command to land Demo Mode at the post-graduation verdict once', () => {
    useOnRamp.getState().resetDemo()
    expect(demoFuture()).toBe('/simulator')
    const { sim, events } = useOnRamp.getState()
    expect(sim.month).toBe(teamDepartures[teamDepartures.length - 1].month + 12)
    expect(run()[sim.month].teamRemaining).toBe(0)
    expect(events).toMatchObject([
      { type: 'simulator.timeline.sought', source: 'simulator', payload: { month: sim.month } },
      { type: 'simulator.verdict.requested', source: 'simulator', payload: { month: sim.month } },
    ])
    demoFuture()
    expect(useOnRamp.getState().events).toEqual(events)
    useOnRamp.getState().resetDemo()
  })

  it('persists dispatches, publishes meaningful actions, and does not rewind the shared clock', () => {
    useOnRamp.getState().resetDemo()
    useOnRamp.getState().advance(2)
    const actions = simulatorActions(useOnRamp.getState)
    const lever = { id: 'assign', kind: 'successor', campusId: 'menlo', month: 7, target: 'both' } as const
    actions.seekSimulator(7)
    actions.saveSimulatorAssumptions({ grants: 0 })
    actions.addSimulatorIntervention(lever)
    expect(useOnRamp.getState().sim).toEqual({ month: 7, config: { grants: 0 }, interventions: [lever] })
    actions.emitSimulatorPlayback(true, 7)
    actions.emitSimulatorPlayback(false, 7)
    actions.removeSimulatorIntervention(lever.id)
    expect(useOnRamp.getState().sim.interventions).toEqual([])
    expect(useOnRamp.getState().clock.simDay).toBe(2)
    expect(useOnRamp.getState().events.filter(({ source }) => source === 'simulator').map(({ type }) => type)).toEqual([
      'simulator.timeline.sought', 'simulator.assumptions.saved', 'simulator.intervention.added',
      'simulator.playback.started', 'simulator.playback.paused', 'simulator.intervention.removed',
    ])
    useOnRamp.getState().resetDemo()
  })
})
