import { describe, expect, it } from 'vitest'
import { searchItems } from './search'

const entries = [
  { id: 'mission', title: 'Mission Control', category: 'Station', to: '/mission', keywords: 'campus network' },
  { id: 'canada', title: 'Cañada College', category: 'Campus', to: '/mission?campus=canada', detail: 'Redwood City' },
  { id: 'college', title: 'College notes', category: 'Memory', to: '/mission?memory=college', keywords: 'Cañada meeting' },
]

describe('command search', () => {
  it('ranks matching titles above terms in the rest of an entry', () => {
    expect(searchItems(entries, 'CANADA').map(({ id }) => id)).toEqual(['canada', 'college'])
    expect(searchItems(entries, 'redwood college').map(({ id }) => id)).toEqual(['canada'])
  })

  it('starts on the station list when the query is empty or only punctuation', () => {
    expect(searchItems(entries, '')).toEqual([entries[0]])
    expect(searchItems(entries, '  -- ')).toEqual([entries[0]])
  })

  it('returns no results for unmatched terms or an empty catalog', () => {
    expect(searchItems(entries, 'canada missing')).toEqual([])
    expect(searchItems([], 'mission')).toEqual([])
  })
})
