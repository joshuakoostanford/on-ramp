import { beforeEach, describe, expect, it } from 'vitest'
import { mayaProfile } from '../data/student'
import { planRoute } from '../engine/routeEngine'
import { beginStudent, chooseProblem, logCheckIn, logRouteAction, reopenRoute, requestMentor, toggleBlocker } from './studentActions'
import { useOnRamp } from './store'
import { projectStudio, recordExternalWork, savePrototype } from './slices/student'

const state = useOnRamp.getState
beforeEach(() => state().resetDemo())

describe('student studio events', () => {
  it('persists a reroute and only finishes the stop for the current action', () => {
    const getAction = () => {
      const { student, clock } = state()
      return planRoute(student.profile, student.routeProgress, { ...clock, blockers: student.blockers }).nextAction(30)!
    }
    const stale = getAction()
    toggleBlocker('credits-expired')
    expect(state().student.route).toContain('prototype-forms')
    logRouteAction(stale)
    expect(state().student.routeProgress.completed.Prototype).toBeUndefined()
    logRouteAction(getAction())
    expect(state().student.routeProgress.completed.Prototype).toBeUndefined()
    expect(recordExternalWork('Prototype', 'Built a Google Form with three questions.')).toBe(true)
    expect(state().student.routeProgress.completed.Prototype?.variantId).toBe('prototype-forms')
    expect(state().events.map(({ type }) => type)).toEqual(['student.route.rerouted', 'student.route.external.recorded', 'student.milestone.completed'])
  })

  it('hands off an empty idea to Radar; selecting a problem starts a fresh route', () => {
    beginStudent({ ...mayaProfile, hasIdea: false })
    expect(state().student.route).toEqual([])
    chooseProblem({ id: 'reuse', title: 'Share move-out items', category: 'environment', people: 'Neighbors' })
    expect(state().student.profile).toMatchObject({ hasIdea: true, goal: 'Share move-out items', category: 'environment' })
    expect(state().student.route).toHaveLength(7)
  })

  it('accepts due check-ins and at most one open mentor request', () => {
    logCheckIn(7, 'Not due yet')
    requestMentor(' ')
    expect(state().student.checkIns).toEqual([])
    expect(state().student.mentorRequests).toEqual([])
    state().advance(7)
    logCheckIn(7, 'One classmate is interested.')
    logCheckIn(7, 'Duplicate')
    requestMentor('Help me choose the first question.')
    requestMentor('Duplicate')
    expect(state().student.checkIns).toHaveLength(1)
    expect(state().student.mentorRequests).toHaveLength(1)
    expect(state().events.at(-1)).toMatchObject({ type: 'student.mentor.requested', source: 'student', payload: { campusId: 'foothill' } })
  })

  it('recovers a prototype built before the first Radar selection', () => {
    beginStudent({ ...mayaProfile, hasIdea: false })
    const brief = projectStudio(state().student).brief
    expect(savePrototype({ ...brief, site: { ...brief.site, audience: 'Neighbors', promise: 'Share tools' } }, '')).toBe(true)
    const previous = structuredClone(state().student)
    chooseProblem({ id: 'reuse', title: 'Share move-out items', category: 'environment', people: 'Neighbors' })
    expect(reopenRoute(state().savedRoutes[0].id)).toBe(true)
    expect(state().student).toEqual(previous)
  })

  it('saves and reopens projects without rolling back campus time or losing the other route', () => {
    state().advance(9)
    logCheckIn(7, 'Asked a night-shift student to test.')
    const maya = structuredClone(state().student)
    beginStudent({ ...mayaProfile, id: 'local-student', provenance: undefined, goal: 'Find low-cost materials' })
    state().advance(6)
    chooseProblem({ id: 'reuse', title: 'Share move-out items', category: 'environment', people: 'Neighbors' })
    const reuse = structuredClone(state().student)
    expect(state().savedRoutes).toHaveLength(2)
    expect(reopenRoute(999)).toBe(false)
    expect(reopenRoute(state().savedRoutes.find(r=>r.student.project.id==='nightshift')!.id)).toBe(true)
    expect(state().student).toEqual(maya)
    expect(state().clock.simDay).toBe(15)
    expect(state().savedRoutes).toHaveLength(2)
    expect(state().savedRoutes[0].student).toEqual(reuse)
    expect(state().events.some(e=>e.type==='student.problem.selected')).toBe(true)
  })
})
