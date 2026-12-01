import { describe, expect, it } from 'vitest'
import { creditCut, emptyPool, fits, optimize, summarize, workshopOffers } from './allocator'
import type { Objective, Offer } from './allocator'
import { allocationState, baselinePool, createMissionSlice } from '../state/slices/mission'

const offer = (id: string, credits: number, reach: number, limitedAccess: number, continuing: number): Offer =>
  ({ id, name: id, cost: { ...emptyPool(), credits, kits: 1 }, reach, limitedAccess, continuing })

describe('workshop allocator', () => {
  const offers = [offer('big', 6, 9, 2, 1), offer('west', 4, 5, 5, 2), offer('east', 4, 5, 4, 5)]
  const pool = { ...emptyPool(), credits: 8, kits: 2 }
  it('beats a largest-first greedy solution and never exceeds any pool', () => {
    const plan = optimize(offers, pool, 'reach')
    expect(plan.selected).toEqual(['east', 'west'])
    expect(plan.reach).toBe(10)
    expect(fits(plan.used, pool)).toBe(true)
    expect(optimize(offers, { ...pool, kits: 1 }, 'reach').selected).toEqual(['big'])
    expect(optimize(offers, emptyPool(), 'reach').selected).toEqual([])
  })
  it('reorders the same offers for access and continuation, and rewards distinct campuses for equity', () => {
    expect(optimize(offers, { ...pool, kits: 1 }, 'access').selected).toEqual(['west'])
    expect(optimize(offers, { ...pool, kits: 1 }, 'continuation').selected).toEqual(['east'])
    expect(optimize([offer('big', 6, 20, 2, 1), ...offers.slice(1)], pool, 'equity').selected).toEqual(['east', 'west'])
  })
  it('matches exhaustive subset scoring for all four objectives with multiple constraints', () => {
    const budgets = [baselinePool, creditCut(baselinePool), { ...baselinePool, volunteerHours: 4, mentorHours: 2 }]
    for (const budget of budgets) {
      const subsets = Array.from({ length: 2 ** workshopOffers.length }, (_, mask) =>
        summarize(workshopOffers, workshopOffers.filter((_, i) => mask & (1 << i)).map(({ id }) => id)))
        .filter(({ used }) => fits(used, budget))
      for (const objective of ['reach', 'access', 'continuation', 'equity'] as Objective[]) {
        expect(optimize(workshopOffers, budget, objective)[objective]).toBe(Math.max(...subsets.map((plan) => plan[objective])))
      }
    }
  })
  it('enforces manual limits and reallocates on credit cut and restoration', () => {
    const { org, mission } = createMissionSlice()
    expect(allocationState(org, mission, { type: 'toggle', id: 'missing' })).toBeNull()
    const changed = allocationState(org, mission, { type: 'toggle', id: 'menlo' })!
    expect(changed.org.allocations).toContainEqual({ campusId: 'menlo', resource: 'credits', amount: 24 })
    expect(allocationState({ ...org, pools: { ...baselinePool, kits: 1 } }, mission, { type: 'toggle', id: 'menlo' })).toBeNull()
    const cut = allocationState(changed.org, changed.mission, { type: 'shock' })!
    expect(creditCut({ ...baselinePool, credits: 95 }).credits).toBe(47)
    expect(cut.org.pools).toEqual(creditCut(baselinePool))
    expect(cut.mission.selected).toEqual(optimize(workshopOffers, creditCut(baselinePool), 'reach').selected)
    const restored = allocationState(cut.org, cut.mission, { type: 'shock' })
    expect(restored?.org.pools).toEqual(baselinePool)
    expect(restored?.mission.selected).toEqual(optimize(workshopOffers, baselinePool, 'reach').selected)
  })
})
