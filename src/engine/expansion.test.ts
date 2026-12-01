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
  const after = rankCampuses(expansionCandidates, { ...defaultWeights, need: 500 })
  expect(after[0].id).toBe('skyline')
  expect(explainMovement(before, after, 'skyline')).toMatchObject({ factor: 'need', direction: 4 })
  expect(explainMovement(before, before, 'skyline')).toBeNull()
})

it('names the campus Cañada actually passes when the access lever is reset', () => {
  const before = rankCampuses(expansionCandidates, { ...defaultWeights, need: 0 })
  const after = rankCampuses(expansionCandidates, defaultWeights)
  expect(before[3].id).toBe('canada')
  expect(after[2].id).toBe('canada')
  expect(explainMovement(before, after, 'canada')).toMatchObject({
    direction: 1, comparedWith: 'West Valley College', factor: 'need', oldWeight: 0, weight: 5,
  })
})

it('keeps an all-zero board unscored without implying any scored reversals', () => {
  const before = rankCampuses(expansionCandidates, defaultWeights)
  const after = rankCampuses(expansionCandidates, zero)
  expect(after.every(({ scored, score }) => !scored && score === 0)).toBe(true)
  expect(after.every(({ id }) => explainMovement(before, after, id) === null)).toBe(true)
})
