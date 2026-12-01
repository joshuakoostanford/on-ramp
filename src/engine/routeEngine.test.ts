import { describe, expect, it } from 'vitest'
import { mayaProfile } from '../data/student'
import { phases, planRoute } from './routeEngine'
import type { RouteProgress } from './routeEngine'

const progress: RouteProgress = { completed: {
  Problem: { day: 0, variantId: 'problem-note' },
  Audience: { day: 0, variantId: 'audience-note' },
}, steps: {}, lastActiveDay: 0 }

describe('adaptive route planning', () => {
  it('orders prerequisites, shows the ready stop, and uses no code for a new builder', () => {
    const plan = planRoute({ ...mayaProfile, tools: [...mayaProfile.tools, 'replit', 'github-pages'] }, progress, { simDay: 0 })
    expect(plan.path.map(({ phase }) => phase)).toEqual(phases)
    expect(plan.path.filter(({ done }) => done).map(({ phase }) => phase)).toEqual(['Problem', 'Audience'])
    expect(plan.path.every(({ variant }) => variant.codeLevel === 'none')).toBe(true)
    expect(plan.nextAction(30)?.stop.variant.id).toBe('prototype-lovable')
    expect(plan.path.find(({ phase }) => phase === 'Validate')?.ready).toBe(false)
  })

  it('gives different, meaningful five and fifteen minute actions without marking the stop complete', () => {
    const plan = planRoute(mayaProfile, progress, { simDay: 0 })
    expect(plan.nextAction(5)).toMatchObject({ title: 'Write a prompt for the first screen.', minutes: 5, finishes: false })
    expect(plan.nextAction(15)).toMatchObject({ title: 'Turn the prompt into a draft and review one screen.', minutes: 15, finishes: false })
    expect(plan.nextAction(30)).toMatchObject({ minutes: 30, finishes: true })
    expect(plan.nextAction(4)).toBeNull()
    expect(plan.nextAction(NaN)).toBeNull()
  })

  it('uses the catalog fallback for expired credits when accessible, and paper otherwise', () => {
    const plan = planRoute(mayaProfile, progress, { simDay: 0, blockers: ['credits-expired'] })
    expect(plan.nextAction(30)?.stop.variant.id).toBe('prototype-forms')
    expect(plan.reasons.join(' ')).toContain('without those credits')
    expect(planRoute({ ...mayaProfile, tools: ['lovable'] }, progress, { simDay: 0, blockers: ['credits-expired'] }).nextAction(30)?.stop.variant.id).toBe('prototype-paper')
  })

  it('routes around a missing computer and a feedback blocker', () => {
    const plan = planRoute({ ...mayaProfile, experience: 'code', tools: ['replit', ...mayaProfile.tools] }, progress, { simDay: 0, blockers: ['no-laptop', 'feedback'] })
    expect(plan.nextAction(30)?.stop.variant.id).toBe('prototype-forms')
    expect(plan.path.find(({ phase }) => phase === 'Validate')?.variant.id).toBe('validate-async')
  })

  it('inserts a recovery stop only when the clock and recent activity support it', () => {
    const overdue = planRoute(mayaProfile, progress, { simDay: 28 })
    expect(overdue.nextAction(5)?.stop.phase).toBe('Recovery')
    expect(overdue.reasons[0]).toContain('Start with what you already made')
    expect(planRoute(mayaProfile, { ...progress, lastActiveDay: 27 }, { simDay: 28 }).nextAction(30)?.stop.phase).toBe('Prototype')
    expect(planRoute(mayaProfile, { ...progress, recoveredDay: 26 }, { simDay: 28 }).nextAction(30)?.stop.phase).toBe('Prototype')
  })

  it('returns no action once the route is complete', () => {
    const completed = Object.fromEntries(phases.map((phase) => [phase, { day: 1, variantId: '' }]))
    const plan = planRoute(mayaProfile, { ...progress, completed }, { simDay: 2 })
    expect(plan.path).toHaveLength(7)
    expect(plan.nextAction(60)).toBeNull()
  })
})

describe('zero-dollar routing', () => {
  it('drops paid tools and routes the prototype through the offline Studio', () => {
    const plan = planRoute({ ...mayaProfile, zeroDollar: true }, progress, { simDay: 0 })
    expect(plan.nextAction(30)?.stop.variant.id).toBe('prototype-studio')
    expect(plan.path.every(({ variant }) => !variant.requires.includes('lovable'))).toBe(true)
    expect(plan.reasons.join(' ')).toContain('Zero-Dollar Build is on')
    expect(planRoute({ ...mayaProfile, zeroDollar: true }, progress, { simDay: 0, blockers: ['no-laptop'] }).nextAction(30)?.stop.variant.id).toBe('prototype-forms')
  })

  it('keeps the method a stop was actually finished with', () => {
    const built = { ...progress, completed: { ...progress.completed, Prototype: { day: 1, variantId: 'prototype-studio' } } }
    expect(planRoute(mayaProfile, built, { simDay: 1 }).path.find(({ phase }) => phase === 'Prototype')).toMatchObject({ label: 'Build in the Studio', done: true })
  })
})
