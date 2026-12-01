import { describe, expect, it } from 'vitest'
import { createCampusSlice, cohortSnapshot } from '../state/slices/campus'
import { seed } from '../data/seed'
import { assignSuccessor, effectiveCustody, handoffPhase, transferNext } from './succession'

describe('campus succession', () => {
  it('gates succession on graduation and a valid candidate', () => {
    const handoff = createCampusSlice().campusHandoffs.foothill
    const candidate = handoff.candidates[0]
    expect(handoffPhase(handoff, 272)).toBe('in-office')
    expect(handoffPhase(handoff, 273)).toBe('vacant')
    expect(assignSuccessor(handoff, 272, candidate)).toBe(handoff)
    expect(assignSuccessor(handoff, 273, 'unknown')).toBe(handoff)
    expect(transferNext(handoff, 273)).toBe(handoff)
    expect(handoffPhase(assignSuccessor(handoff, 273, candidate), 273)).toBe('transfer')
  })

  it('transfers one record per action and keeps the program in service at the end', () => {
    const handoff = createCampusSlice().campusHandoffs.menlo
    let next = assignSuccessor(handoff, 300, handoff.candidates[1])
    expect(assignSuccessor(next, 300, handoff.candidates[0])).toBe(next)
    for (const [i, item] of handoff.items.entries()) {
      const transferred = transferNext(next, 300)
      expect(next.received).toHaveLength(i)
      expect(transferred.received.at(-1)).toBe(item.id)
      expect(transferred.receivedOn?.[item.id]).toBe(300)
      next = transferred
    }
    expect(handoffPhase(next, 300)).toBe('continued')
    expect(transferNext(next, 300)).toBe(next)
  })

  it('resolves active leadership and custody at each leg of the relay', () => {
    const handoff = createCampusSlice().campusHandoffs.foothill
    const lead = { name: handoff.lead, provenance: 'synthetic' }
    expect(effectiveCustody(handoff, 272)).toMatchObject({ lead, readiness: { score: 100 } })
    expect(effectiveCustody(handoff, 273)).toMatchObject({ lead: null, readiness: { score: 0 } })
    const [first] = handoff.items
    const name = handoff.candidates[1]
    const assigned = assignSuccessor(handoff, 273, name)
    expect(effectiveCustody(assigned, 273)).toMatchObject({ lead: null, readiness: { score: 0 } })
    const custody = effectiveCustody(transferNext(assigned, 274), 274)
    expect(custody.items[0]).toMatchObject({ id: first.id, owner: { name, provenance: 'synthetic' }, acceptedDay: 274 })
    expect(custody.items[1].owner).toBeNull()
  })
})

describe('campus cohort', () => {
  it('derives progress from Student Studio and does not regress existing cohort rows', () => {
    const cohort = createCampusSlice().cohort
    const first = () => cohortSnapshot(cohort, student).find(({ id }) => id === 'maya')?.stage
    const student = structuredClone(seed.student)
    expect(first()).toBe('attended')
    student.routeProgress.completed.Prototype = { day: 1, variantId: 'prototype' }
    expect(first()).toBe('first-project')
    student.checkIns.push({ checkpoint: 1, day: 1, note: 'Tried a draft' })
    expect(first()).toBe('first-project')
    student.checkIns.push({ checkpoint: 7, day: 7, note: 'Tested the draft again' })
    expect(first()).toBe('continued')
    student.validation.push({ id: 'trial', feedback: 'Needs sign-in copy', simDay: 7 })
    expect(first()).toBe('validated')
    student.mentorStatus = 'mentoring'
    expect(first()).toBe('mentoring')
  })
})
