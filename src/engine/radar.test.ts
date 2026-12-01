import { describe, expect, it } from 'vitest'
import { problems } from '../data/problems'
import { radarFit } from './radar'

describe('radar fit', () => {
  const brief = problems.find(({ id }) => id === 'language')!
  it('moves a brief inward when interest, skills and time align', () => {
    expect(radarFit(brief, 'local', 'code', 60)).toBe(4)
    expect(radarFit(brief, 'all', 'low', 30)).toBe(2)
  })
  it('does not give any points when all filters are missed', () => {
    expect(radarFit(brief, 'work', 'none', 0)).toBe(0)
  })
})
