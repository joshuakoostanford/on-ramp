export const resources = ['credits', 'volunteerHours', 'mentorHours', 'kits'] as const
export type Resource = typeof resources[number]
export type Pool = Record<Resource, number>
export type Objective = 'reach' | 'access' | 'continuation' | 'equity'
export type Offer = { id: string; name: string; cost: Pool; reach: number; limitedAccess: number; continuing: number }
export type Plan = { selected: string[]; used: Pool; reach: number; access: number; continuation: number; equity: number }
export const emptyPool = (): Pool => ({ credits: 0, volunteerHours: 0, mentorHours: 0, kits: 0 })

export function creditCut(pool: Pool): Pool {
  return { ...pool, credits: Math.floor(pool.credits / 2) }
}

export function summarize(offers: Offer[], selected: string[]): Plan {
  const plan: Plan = { selected: [], used: emptyPool(), reach: 0, access: 0, continuation: 0, equity: 0 }
  for (const offer of offers) {
    if (!selected.includes(offer.id)) continue
    plan.selected.push(offer.id)
    for (const resource of resources) plan.used[resource] += offer.cost[resource]
    plan.reach += offer.reach
    plan.access += offer.limitedAccess
    plan.continuation += offer.continuing
    plan.equity++
  }
  return plan
}

export function fits(used: Pool, pool: Pool) {
  return resources.every((resource) => used[resource] <= pool[resource])
}

export function optimize(offers: Offer[], pool: Pool, objective: Objective): Plan {
  const ordered = [...offers].sort((a, b) => a.id.localeCompare(b.id))
  let best = summarize(ordered, [])
  const visit = (index: number, plan: Plan) => {
    if (plan[objective] > best[objective] || (plan[objective] === best[objective] && plan.reach > best.reach)) best = plan
    for (let i = index; i < ordered.length; i++) {
      const { id, cost, reach, limitedAccess, continuing } = ordered[i]
      const used = { ...plan.used }
      for (const resource of resources) used[resource] += cost[resource]
      if (fits(used, pool)) visit(i + 1, {
        used, selected: [...plan.selected, id], reach: plan.reach + reach,
        access: plan.access + limitedAccess, continuation: plan.continuation + continuing, equity: plan.equity + 1,
      })
    }
  }
  visit(0, best)
  return best
}

export const workshopOffers: Offer[] = [
  { id: 'menlo', name: 'Menlo College', cost: { credits: 24, volunteerHours: 4, mentorHours: 3, kits: 2 }, reach: 30, limitedAccess: 10, continuing: 12 },
  { id: 'foothill', name: 'Foothill College', cost: { credits: 28, volunteerHours: 5, mentorHours: 4, kits: 2 }, reach: 36, limitedAccess: 13, continuing: 16 },
  { id: 'de-anza', name: 'De Anza College', cost: { credits: 30, volunteerHours: 7, mentorHours: 2, kits: 2 }, reach: 42, limitedAccess: 20, continuing: 7 },
  { id: 'canada', name: 'Cañada College', cost: { credits: 20, volunteerHours: 4, mentorHours: 2, kits: 1 }, reach: 22, limitedAccess: 17, continuing: 6 },
  { id: 'csm', name: 'College of San Mateo', cost: { credits: 36, volunteerHours: 6, mentorHours: 3, kits: 2 }, reach: 46, limitedAccess: 12, continuing: 8 },
  { id: 'skyline', name: 'Skyline College', cost: { credits: 18, volunteerHours: 3, mentorHours: 1, kits: 1 }, reach: 18, limitedAccess: 14, continuing: 4 },
  { id: 'west-valley', name: 'West Valley College', cost: { credits: 16, volunteerHours: 2, mentorHours: 2, kits: 1 }, reach: 15, limitedAccess: 6, continuing: 6 },
]
