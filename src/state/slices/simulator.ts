import { academicDate, leverDefinitions, MAX_MONTH } from '../../engine/simulator'
import type { AssumptionOverrides, CampusSignals, Intervention } from '../../engine/simulator'
import type { AppEvent, AppState } from '../store'
import { inputsFor } from './finance'
import { modelFinance } from '../../engine/finance'

type SimulatorState = { month: number; config: AssumptionOverrides; interventions: Intervention[] }
export type SimulatorSlice = { sim: SimulatorState }

export const createSimulatorSlice = (): SimulatorSlice => ({
  sim: { month: 0, config: {}, interventions: [] },
})

export function simulatorTimeline(interventions: readonly Intervention[]) {
  return interventions.filter((lever) => Object.hasOwn(leverDefinitions, lever.kind))
}

export function simulatorBudget(finance: AppState['finance']) {
  const projection = modelFinance(inputsFor(finance), finance.shocks)
  const [grants, corporate, individual] = projection.cashLines
  return {
    ...finance.inputs,
    slotsPerWorkshop: projection.seats,
    revenue: { grants, corporate, individual, inKindCredits: projection.inKindSupport },
    suppliesPerWorkshop: projection.suppliesPerWorkshop,
    travelPerWorkshop: projection.travelPerWorkshop,
    expenses: { ...finance.inputs.expenses, managementAndGeneral: finance.inputs.expenses.managementAndGeneral +
      projection.staffingCost + projection.infrastructure },
  }
}

export function pendingSimulatorVerdict(events: readonly AppEvent[]) {
  for (let index = events.length - 1; index >= 0; index--) {
    const { id, type, source } = events[index]
    if (source !== 'simulator') continue
    if (type === 'simulator.timeline.sought') return undefined
    if (type === 'simulator.verdict.requested') return id
  }
}

export function simulatorCampusSignals(events: readonly AppEvent[], studentId: string): CampusSignals {
  const campuses: CampusSignals = {}
  const mentors = new Set<string>()
  const builds = new Set<string>()
  for (const { type, source, payload } of events) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload) || typeof payload.campusId !== 'string') continue
    const { campusId } = payload
    if (source === 'campus' && typeof payload.successor === 'string'
      && (type === 'campus.handoff.accepted' || (type === 'campus.handoff.item.transferred' && payload.continues === true))) {
      (campuses[campusId] ??= {}).acceptedLead = payload.successor
    }
    if (source !== 'student') continue
    const key = JSON.stringify([campusId, payload.studentId ?? studentId])
    if (type === 'student.mentor.joined' && !mentors.has(key)) {
      mentors.add(key)
      const campus = campuses[campusId] ??= {}
      campus.joinedMentors = (campus.joinedMentors ?? 0) + 1
    }
    if (type === 'student.milestone.completed' && payload.phase === 'Prototype' && !builds.has(key)) {
      builds.add(key)
      const campus = campuses[campusId] ??= {}
      campus.firstBuilders = (campus.firstBuilders ?? 0) + 1
    }
  }
  return campuses
}

export function simulatorActions(getState: () => AppState) {
  return {
    seekSimulator(month: number) {
      const store = getState()
      const next = Math.max(0, Math.min(MAX_MONTH, Math.round(month)))
      if (!Number.isFinite(next) || next === (store.sim.month ?? 0)) return
      store.commit('simulator.timeline.sought', 'simulator', { month: next, simDay: academicDate(next).day },
        ({ sim }) => ({ sim: { ...sim, month: next } }))
    },
    requestSimulatorVerdict() {
      const { events, sim, emit } = getState()
      if (!pendingSimulatorVerdict(events)) emit('simulator.verdict.requested', 'simulator', { month: sim.month })
    },
    saveSimulatorAssumptions(config: AssumptionOverrides) {
      getState().commit('simulator.assumptions.saved', 'simulator', { ...config },
        ({ sim }) => ({ sim: { ...sim, config } }))
    },
    addSimulatorIntervention(input: Intervention) {
      if (simulatorTimeline(getState().sim.interventions).some(({ id }) => id === input.id)) return
      getState().commit('simulator.intervention.added', 'simulator', input,
        ({ sim }) => ({ sim: { ...sim, interventions: [...simulatorTimeline(sim.interventions), input] } }))
    },
    removeSimulatorIntervention(id: string) {
      const store = getState()
      const lever = simulatorTimeline(store.sim.interventions).find((item) => item.id === id)
      if (!lever) return
      store.commit('simulator.intervention.removed', 'simulator', { id, month: lever.month, kind: lever.kind, target: lever.target },
        ({ sim }) => ({ sim: { ...sim, interventions: simulatorTimeline(sim.interventions).filter((item) => item.id !== id) } }))
    },
    emitSimulatorPlayback(playing: boolean, month: number) {
      getState().emit(playing ? 'simulator.playback.started' : 'simulator.playback.paused', 'simulator', { month })
    },
  }
}
