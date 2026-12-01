import { seed } from '../../data/seed'
import type { Campus } from '../../data/seed'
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
    cutPlan?: { before: string[]; after: string[] }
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
      delete next.cutPlan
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
  if (action.type === 'shock' && next.preCutCredits !== null) next.cutPlan = { before: mission.selected, after: next.selected }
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
  'campus.replication.station.added': 'Illustrative station added',
  'campus.handoff.item.transferred': 'Leadership handed off',
} as const

type NetworkSignal = {
  id: string; label: typeof networkSignals[keyof typeof networkSignals]; campusId: string
  sourceId?: string; successor?: string; studentId?: string; nextStudentId?: string; role?: string
  provenance?: 'illustrative' | 'synthetic'
}

export function networkSignal(event: AppEvent, fallbackCampus: string | null): NetworkSignal | null {
  if (!Object.hasOwn(networkSignals, event.type)) return null
  const label = networkSignals[event.type as keyof typeof networkSignals]
  const payload = event.payload && typeof event.payload === 'object' && !Array.isArray(event.payload) ? event.payload : {}
  if (event.type === 'student.milestone.completed' && payload.phase !== 'Prototype') return null
  const campusId = typeof payload.campusId === 'string' ? payload.campusId : event.source === 'student' ? fallbackCampus : null
  if (!campusId) return null
  const sourceId = typeof payload.sourceId === 'string' ? payload.sourceId : undefined
  const successor = typeof payload.successor === 'string' ? payload.successor : undefined
  const studentId = typeof payload.studentId === 'string' ? payload.studentId : undefined
  if (event.type === 'campus.replication.station.added') {
    if (!sourceId || !payload.name || sourceId === campusId) return null
    return { id: event.id, label, campusId, sourceId, provenance: 'illustrative' }
  }
  if (event.type === 'campus.handoff.item.transferred' && (payload.continues !== true || !successor)) return null
  if (event.type === 'student.mentor.joined') {
    const { nextStudentId, role, provenance } = payload
    if (!studentId || typeof nextStudentId !== 'string' || typeof role !== 'string') return null
    return { id: event.id, label, campusId, studentId, nextStudentId, role, ...(provenance === 'synthetic' && { provenance }) }
  }
  return { id: event.id, label, campusId, ...(studentId && { studentId }), ...(successor && { successor }) }
}

export function replicationRoutes(events: AppEvent[]) {
  const routes = new Map<string, string>()
  for (const event of events) {
    if (event.type !== 'campus.replication.station.added') continue
    const signal = networkSignal(event, null)
    if (signal?.sourceId) routes.set(signal.campusId, signal.sourceId)
  }
  return [...routes].map(([to, from]) => [from, to] as const)
}

export type HandoffRecord = {
  lead: string; graduateDay: number; successor: string | null; received: string[]; items: { id: string }[]
}

export function campusLeadership(campus: Campus, events: AppEvent[], day: number, record?: HandoffRecord) {
  const completed = [...events].reverse().find((event) => event.type === 'campus.handoff.item.transferred'
    && networkSignal(event, null)?.campusId === campus.id)
  const received = completed && networkSignal(completed, null)?.successor
  if (record) {
    const continued = record.successor && record.items.length > 0 && record.items.every(({ id }) => record.received.includes(id))
    return { active: continued ? record.successor : day < record.graduateDay ? record.lead : null,
      outgoing: record.lead, successor: record.successor }
  }
  const hostOnly = campus.workshops.some(({ host }) => host === campus.leader)
  return { active: received || (hostOnly ? null : campus.leader), outgoing: null, successor: received || campus.successor }
}
