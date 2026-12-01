import { describe, expect, it } from 'vitest'
import { flowReport, hasFollowUpBuild, modelMultiplier, multiplierDefaults, nextMultiplierBranch, theoryReport } from './impact'
import { changeTheoryLink, inspectFlowStage, inspectTheoryLink } from '../state/slices/observatory'
import { useOnRamp } from '../state/store'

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

  it('requires a dated later prototype version for the same student and project, not a check-in', () => {
    const build = { source: 'student', type: 'student.build.prototype.saved', t: 32, payload: { studentId: 'maya', projectId: 'nightshift', version: 2 } }
    const observed = (event: Partial<typeof build> | { t: number; type: string; payload: unknown }) =>
      hasFollowUpBuild([{ ...build, ...event }], 'maya', 'nightshift', 2)
    expect(observed(build)).toBe(true)
    expect(observed({ t: 2 })).toBe(false)
    expect(observed({ t: 33 })).toBe(false)
    expect(observed({ t: 45, type: 'student.check-in.logged', payload: { checkpoint: 30, note: 'I did not return.' } })).toBe(false)
    expect(observed({ payload: { ...build.payload, version: 1 } })).toBe(false)
    expect(observed({ payload: { ...build.payload, projectId: 'another-project' } })).toBe(false)
    expect(observed({ payload: { ...build.payload, studentId: 'sam' } })).toBe(false)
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

  it('identifies the additional resources to open the next branch', () => {
    expect(nextMultiplierBranch(multiplierDefaults)).toEqual({ hours: 8, kits: 0, hosts: 0 })
    expect(nextMultiplierBranch({ ...multiplierDefaults, kits: 0, hosts: 0 })).toEqual({ hours: 0, kits: 1, hosts: 1 })
  })

  it('persists inspected stations and theory links separately from interrupted links', () => {
    useOnRamp.getState().resetDemo()
    try {
      inspectTheoryLink(useOnRamp.getState(), 1)
      expect(useOnRamp.getState().observatory).toMatchObject({ theoryFocus: 1 })
      expect(useOnRamp.getState().observatory.failed).toBeUndefined()
      changeTheoryLink(useOnRamp.getState(), 1)
      inspectTheoryLink(useOnRamp.getState(), 3)
      inspectFlowStage(useOnRamp.getState(), 4, 'Community contribution')
      expect(useOnRamp.getState().observatory).toMatchObject({ failed: [1], theoryFocus: 3, flowStage: 4 })
    } finally {
      useOnRamp.getState().resetDemo()
    }
  })
})
