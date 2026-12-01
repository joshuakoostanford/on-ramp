import { describe, expect, it } from 'vitest'
import { financialBaseline } from '../data/financials'
import { campusSeed } from '../data/seed'
import { simulatorActions } from '../state/slices/simulator'
import { useOnRamp } from '../state/store'
import {
  academicDate, campusInputs, continuityVerdict, horizons, MAX_MONTH, resolveAssumptions,
  simulateWorld, teamDepartures,
} from './simulator'
import type { AssumptionOverrides, Intervention, SimulationCampus, World } from './simulator'

const main: SimulationCampus = { id: 'local', name: 'Local College', active: true, readiness: null, hasSuccessor: false, knowledge: 0 }
const candidate: SimulationCampus = { ...main, id: 'new', name: 'New College', active: false }
const common = {
  openingRate: 0, seats: 10, attendance: 100, firstProject: 100, startingMentors: 1, mentorCapacity: 10,
  summer: 0, onRamp: { followUp: 100, repeat: 100, mentorConversion: 100, documentation: 100, retention: 100, readiness: 100, reuse: 0 },
} satisfies AssumptionOverrides
const run = (changes: AssumptionOverrides = {}, levers: Intervention[] = [], inputs = [main, candidate], world: World = 'onRamp') =>
  simulateWorld(inputs, resolveAssumptions({ ...common, ...changes }), world, levers)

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
      readiness: { docs: .6, training: 80 }, knowledge: [{ id: 'kit', title: 'Run sheet', text: '' }],
    }])
    const replica = run({}, [], campuses)[0].campuses.find(({ id }) => id === 'replica')
    expect(replica).toMatchObject({ name: 'Replica College', open: true, successor: true, readiness: .7, documented: .2 })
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
      headline: 'No independent activity yet', independent: [],
      interventions: expect.arrayContaining(['Raise volunteer capacity or reuse more curriculum.']),
    })
  })
})

describe('continuity store events', () => {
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
