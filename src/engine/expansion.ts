export const factors = ['need', 'reach', 'relationships', 'leadership', 'travel', 'volunteers', 'recurrence'] as const
export type Factor = typeof factors[number]
export type Weights = Record<Factor, number>
export type Candidate = { id: string; name: string; ratings: Weights; unknown: string[] }
export const defaultWeights: Weights = { need: 5, reach: 4, relationships: 4, leadership: 3, travel: 2, volunteers: 2, recurrence: 3 }

export function rankCampuses(candidates: Candidate[], weights: Weights) {
  const total = factors.reduce((sum, key) => sum + Math.max(0, weights[key]), 0)
  return candidates.map((campus) => {
    const contributions = factors.map((factor) => {
      const weight = Math.max(0, weights[factor])
      return { factor, weight, points: total ? campus.ratings[factor] * weight / total : 0 }
    }).sort((a, b) => b.points - a.points)
    return { ...campus, scored: total > 0, score: contributions.reduce((sum, { points }) => sum + points, 0), contributions }
  }).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
}

export function explainMovement(previous: ReturnType<typeof rankCampuses>, current: ReturnType<typeof rankCampuses>, id: string) {
  const before = previous.findIndex((row) => row.id === id)
  const after = current.findIndex((row) => row.id === id)
  const direction = before - after
  const oldRow = previous[before], newRow = current[after]
  if (!oldRow?.scored || !newRow?.scored || !direction) return null
  const crossed = current.flatMap((rival) => {
    if (rival.id === id || !rival.scored) return []
    const oldRival = previous.find((row) => row.id === rival.id)
    if (!oldRival?.scored || direction * (oldRow.score - oldRival.score) >= -1e-9 ||
      direction * (newRow.score - rival.score) <= 1e-9) return []
    const drivers = newRow.contributions.map(({ factor, weight }) => {
      const oldWeight = oldRow.contributions.find((entry) => entry.factor === factor)!.weight
      return { factor, weight, oldWeight, effect: Math.sign(direction) * (weight - oldWeight) * (newRow.ratings[factor] - rival.ratings[factor]) }
    }).filter(({ effect }) => effect > 0).sort((a, b) => b.effect - a.effect)
    const driver = drivers[0]
    return driver ? [{ comparedWith: rival.name, ...driver }] : []
  }).sort((a, b) => b.effect - a.effect)
  return crossed.length ? { direction, ...crossed[0], crossed } : null
}

function candidate(id: string, name: string, values: number[], unknown: string[]): Candidate {
  return { id, name, ratings: Object.fromEntries(factors.map((factor, i) => [factor, values[i]])) as Weights, unknown }
}

export const expansionCandidates = [
  candidate('de-anza', 'De Anza College', [90, 94, 30, 60, 75, 68, 87], ['Club contact', 'Volunteer availability']),
  candidate('canada', 'Cañada College', [96, 64, 53, 55, 92, 73, 74], ['Student access barriers', 'Lead availability']),
  candidate('csm', 'College of San Mateo', [72, 98, 70, 61, 85, 76, 91], ['Club interest', 'Recurring room access']),
  candidate('skyline', 'Skyline College', [98, 55, 41, 48, 50, 62, 67], ['Travel time', 'Workshop demand']),
  candidate('west-valley', 'West Valley College', [63, 56, 61, 84, 64, 86, 71], ['Lead availability', 'Volunteer travel']),
]
