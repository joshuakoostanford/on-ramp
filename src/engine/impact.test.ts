import { describe, expect, it } from 'vitest'
import { flowReport, modelMultiplier, multiplierDefaults, theoryReport } from './impact'

describe('impact models', () => {
  it('uses the preceding station as denominator, includes demo records, and measures loss', () => {
    expect(flowReport('menlo', [1, 2]).slice(0, 4)).toEqual([
      { count: 34, denominator: 34, drop: 0, conversion: 1 },
      { count: 26, denominator: 34, drop: 8, conversion: 26 / 34 },
      { count: 15, denominator: 26, drop: 11, conversion: 15 / 26 },
      { count: 8, denominator: 15, drop: 7, conversion: 8 / 15 },
    ])
    expect(flowReport(null, [0])[0].count).toBe(81)
    expect(flowReport('skyline', [-1])[1]).toEqual({ count: 0, denominator: 0, drop: 0, conversion: null })
  })

  it('stops modeled passage downstream of the earliest failed link', () => {
    expect(theoryReport([])).toEqual([100, 80, 56, 33, 13])
    expect(theoryReport([2, 3])).toEqual([100, 80, 56, 0, 0])
    expect(theoryReport([0])).toEqual([100, 0, 0, 0, 0])
    expect(theoryReport([3])).toEqual([100, 80, 56, 33, 0])
  })

  it('bounds a cycle by mentor time, campus hosts, kits and demand', () => {
    expect(modelMultiplier(multiplierDefaults)).toEqual({ hoursAvailable: 16, capacity: 8, addedCampuses: 1, builders: 8, unusedCapacity: 0 })
    expect(modelMultiplier({ ...multiplierDefaults, mentors: 0 }).addedCampuses).toBe(0)
    expect(modelMultiplier({ ...multiplierDefaults, kits: 0 }).addedCampuses).toBe(0)
    expect(modelMultiplier({ ...multiplierDefaults, hours: 24, hosts: 1 }).addedCampuses).toBe(1)
    expect(modelMultiplier({ ...multiplierDefaults, hours: 24 }).addedCampuses).toBe(2)
    expect(modelMultiplier({ ...multiplierDefaults, hours: 8 }).addedCampuses).toBe(0)
    expect(modelMultiplier({ ...multiplierDefaults, hours: 128, hosts: 0 })).toMatchObject({ builders: 8, unusedCapacity: 56 })
    expect(modelMultiplier({ ...multiplierDefaults, hoursPerBuilder: 8 })).toMatchObject({ capacity: 2, addedCampuses: 0 })
  })
})
