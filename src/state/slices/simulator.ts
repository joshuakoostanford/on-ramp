import { academicDate, leverDefinitions, MAX_MONTH } from '../../engine/simulator'
import type { AssumptionOverrides, Intervention } from '../../engine/simulator'
import type { AppState } from '../store'

type SimulatorState = { month: number; config: AssumptionOverrides; interventions: Intervention[] }
export type SimulatorSlice = { sim: SimulatorState }

export const createSimulatorSlice = (): SimulatorSlice => ({
  sim: { month: 0, config: {}, interventions: [] },
})

export function simulatorTimeline(interventions: readonly Intervention[]) {
  return interventions.filter((lever) => Object.hasOwn(leverDefinitions, lever.kind))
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
    saveSimulatorAssumptions(config: AssumptionOverrides) {
      getState().commit('simulator.assumptions.saved', 'simulator', { ...config },
        ({ sim }) => ({ sim: { ...sim, config } }))
    },
    addSimulatorIntervention(input: Intervention) {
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
