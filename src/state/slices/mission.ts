import { seed } from '../../data/seed'
import { creditCut, fits, optimize, resources, summarize, workshopOffers } from '../../engine/allocator'
import type { Objective } from '../../engine/allocator'
import { defaultWeights } from '../../engine/expansion'
import type { Factor } from '../../engine/expansion'
import { memorySeed } from '../../engine/memory'
import type { MemoryDoc } from '../../engine/memory'
import type { AppEvent } from '../store'

export const baselinePool = { credits: 94, volunteerHours: 18, mentorHours: 10, kits: 7 }
export type MissionSlice = {
  org: Omit<typeof seed.org, 'memory'> & { memory: MemoryDoc[] }
  mission: {
    weights: typeof defaultWeights
    selected: string[]
    objective: Objective
    preCutCredits: number | null
    mode: 'manual' | 'optimized'
  }
}

export const createMissionSlice = (): MissionSlice => ({
  org: { ...structuredClone(seed.org), pools: { ...baselinePool }, memory: structuredClone(memorySeed) },
  mission: { weights: { ...defaultWeights }, selected: [], objective: 'reach', preCutCredits: null, mode: 'manual' },
})

export function withWeight(mission: MissionSlice['mission'], factor: Factor, weight: number) {
  return { ...mission, weights: { ...mission.weights, [factor]: weight } }
}

export function allocationState(
  org: MissionSlice['org'], mission: MissionSlice['mission'],
  action: { type: 'objective'; objective: Objective } | { type: 'toggle'; id: string } | { type: 'optimize' } | { type: 'shock' },
): MissionSlice | null {
  const next = { ...mission }
  let pool = org.pools
  if (action.type === 'shock') {
    if (next.preCutCredits === null) {
      next.preCutCredits = pool.credits
      pool = creditCut(pool)
    } else {
      pool = { ...pool, credits: next.preCutCredits }
      next.preCutCredits = null
    }
  }
  if (action.type === 'objective') next.objective = action.objective
  if (action.type === 'toggle') {
    if (!workshopOffers.some(({ id }) => id === action.id)) return null
    next.selected = next.selected.includes(action.id) ? next.selected.filter((id) => id !== action.id) : [...next.selected, action.id]
    if (!fits(summarize(workshopOffers, next.selected).used, pool)) return null
    next.mode = 'manual'
  } else if (action.type !== 'objective' || next.mode === 'optimized') {
    next.selected = optimize(workshopOffers, pool, next.objective).selected
    next.mode = 'optimized'
  }
  return {
    org: {
      ...org,
      pools: pool,
      allocations: workshopOffers.filter(({ id }) => next.selected.includes(id)).flatMap(({ id, cost }) =>
        resources.map((resource) => ({ campusId: id, resource, amount: cost[resource] }))),
    },
    mission: next,
  }
}

export const networkSignals = {
  'project.completed': 'Project completed',
  'student.project.completed': 'Project completed',
  'student.milestone.completed': 'First prototype completed',
  'mentor.joined': 'Mentor joined',
  'student.mentor.joined': 'Mentor joined',
  'campus.launched': 'Campus launched',
  'campus.handoff': 'Leadership handed off',
  'campus.handoff.completed': 'Leadership handed off',
} as const

export function networkSignal(event: AppEvent, fallbackCampus: string | null) {
  if (!Object.hasOwn(networkSignals, event.type)) return null
  const label = networkSignals[event.type as keyof typeof networkSignals]
  const payload = event.payload && typeof event.payload === 'object' && !Array.isArray(event.payload) ? event.payload : {}
  if (event.type === 'student.milestone.completed' && payload.phase !== 'Prototype') return null
  const campusId = typeof payload.campusId === 'string' ? payload.campusId : event.source === 'student' ? fallbackCampus : null
  return campusId ? { id: event.id, label, campusId } : null
}
