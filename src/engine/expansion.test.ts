import { expect, it } from 'vitest'
import { defaultWeights, expansionCandidates, explainMovement, factors, rankCampuses } from './expansion'
import type { Weights } from './expansion'

const zero = Object.fromEntries(factors.map((factor) => [factor, 0])) as Weights
it('normalizes weight contributions and surfaces the assumptions', () => {
  const ranking = rankCampuses(expansionCandidates, { ...zero, need: 1, reach: 3 })
  expect(ranking[0].score).toBe((ranking[0].ratings.need + 3 * ranking[0].ratings.reach) / 4)
  expect(ranking[0].contributions[0].factor).toBe('reach')
  expect(ranking[0].unknown).not.toHaveLength(0)
  expect(rankCampuses(expansionCandidates, { ...zero, travel: -1 }).every(({ score }) => score === 0)).toBe(true)
})
it('explains rank changes by relative contribution, not the unchanged rating', () => {
  const before = rankCampuses(expansionCandidates, defaultWeights)
  const after = rankCampuses(expansionCandidates, { ...zero, need: 5 })
  expect(after[0].id).toBe('skyline')
  expect(explainMovement(before, after, 'skyline')).toMatchObject({ factor: 'need', direction: 4 })
  expect(explainMovement(before, before, 'skyline')).toBeNull()
})
