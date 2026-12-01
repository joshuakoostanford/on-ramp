import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { seed } from '../data/seed'
import { createCampusSlice } from './slices/campus'
import { createFinanceSlice } from './slices/finance'
import { createMissionSlice } from './slices/mission'
import { createObservatorySlice } from './slices/observatory'
import { createSimulatorSlice } from './slices/simulator'
import { createStudentSlice } from './slices/student'

export type Environment = 'landing' | 'student' | 'campus' | 'mission' | 'observatory' | 'finance' | 'simulator' | 'present' | 'launch' | 'film' | 'system'
type JSONValue = null | boolean | string | number | JSONValue[] | { [key: string]: JSONValue }
export type AppEvent = { id: string; t: number; type: string; source: Environment; payload: JSONValue }

type AppData = ReturnType<typeof initial>
export type AppState = AppData & {
  emit: (type: string, source: Environment, payload?: JSONValue) => void
  commit: (type: string, source: Environment, payload: JSONValue, update: (state: AppData) => Partial<Omit<AppData, 'events'>>) => void
  advance: (days: number, source?: Environment) => void
  resetDemo: () => void
  exportState: () => string
}

function initial() {
  return {
    clock: structuredClone(seed.clock), demo: structuredClone(seed.demo), events: [] as AppEvent[],
    ...createCampusSlice(),
    ...createFinanceSlice(),
    ...createMissionSlice(),
    ...createObservatorySlice(),
    ...createSimulatorSlice(),
    ...createStudentSlice(),
  }
}
const snapshot = (state: AppState): AppData => {
  const { emit: _emit, commit: _commit, advance: _advance, resetDemo: _reset, exportState: _export, ...data } = state
  return data
}
const fallbackStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} }

export const useOnRamp = create<AppState>()(persist((set, get) => ({
  ...initial(),
  commit: (type, source, payload, update) => set((state) => {
    const delta = update(state)
    const t = (delta.clock ?? state.clock).simDay
    const id = globalThis.crypto.randomUUID?.() ?? globalThis.crypto.getRandomValues(new Uint32Array(4)).join('-')
    return { ...delta, events: [...state.events, { id, t, type, source, payload }] }
  }),
  emit: (type, source, payload = null) => get().commit(type, source, payload, () => ({})),
  advance: (days, source = 'system') => {
    if (!Number.isSafeInteger(days) || days <= 0 || !Number.isSafeInteger(get().clock.simDay + days)) return
    get().commit('clock.advanced', source, { days }, ({ clock }) => ({ clock: { ...clock, simDay: clock.simDay + days } }))
  },
  resetDemo: () => set(initial()),
  exportState: () => {
    const json = JSON.stringify(snapshot(get()), null, 2)
    if (typeof document !== 'undefined') {
      const href = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      const link = document.createElement('a')
      link.href = href
      link.download = 'on-ramp-state.json'
      link.click()
      setTimeout(() => URL.revokeObjectURL(href), 0)
    }
    return json
  },
}), {
  name: 'onramp-v1',
  version: 1,
  storage: createJSONStorage(() => {
    try { return typeof window === 'undefined' ? fallbackStorage : window.localStorage }
    catch { return fallbackStorage }
  }),
  partialize: snapshot,
  merge: (persisted, current) => {
    const saved = persisted as Partial<AppData> | undefined
    if (!saved?.student) return { ...current, ...saved }
    const previous = saved.student
    const legacy = !previous.routeProgress
    return {
      ...current, ...saved,
      student: {
        ...current.student, ...previous,
        ...(legacy ? { blockers: current.student.blockers, tools: current.student.tools } : {}),
        profile: { ...current.student.profile, ...previous.profile },
      },
    }
  },
}))
