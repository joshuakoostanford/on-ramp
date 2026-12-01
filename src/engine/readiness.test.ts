import { describe, expect, it } from 'vitest'
import { campusReadiness } from './readiness'
import type { TransferItem } from './readiness'

const items: TransferItem[] = [
  { id: 'a', title: 'Run sheet', text: '', category: 'Knowledge' },
  { id: 'b', title: 'Venue', text: '', category: 'Relationship' },
  { id: 'c', title: 'Sign-in', text: '', category: 'Responsibility' },
  { id: 'd', title: 'Follow-up', text: '', category: 'Responsibility' },
]

describe('campus readiness', () => {
  it('weighs custody and active leadership independently', () => {
    expect(campusReadiness(items, [], false).score).toBe(0)
    expect(campusReadiness(items, ['a', 'c', 'c', 'unknown'], false).components.map(({ value }) => value)).toEqual([0, 25, 13, 0])
    expect(campusReadiness(items, ['a', 'b', 'c', 'd'], true).score).toBe(100)
  })

  it('keeps missing records from counting as ready and explains why', () => {
    const readiness = campusReadiness([], [], true)
    expect(readiness.score).toBe(25)
    expect(readiness.components[1].detail).toBe('Nothing has been recorded.')
  })
})
