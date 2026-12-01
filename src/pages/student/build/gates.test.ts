import { beforeEach, describe, expect, it } from 'vitest'
import { simulatedExample } from '../../../engine/feedback'
import { planRoute } from '../../../engine/routeEngine'
import { logRouteAction, changeTime } from '../../../state/studentActions'
import { checklist, joinMentor, mentorAssignments, phaseEvidence, projectStudio, recordObservation, saveLaunch, savePrototype, saveStudioBrief, setZeroDollar } from '../../../state/slices/student'
import type { StudioBrief } from '../../../state/slices/student'
import { useOnRamp } from '../../../state/store'
import { demoGiveForward } from './demo'

const state = useOnRamp.getState
const studio = () => projectStudio(state().student)
const finishFromRoute = () => {
  const { student, clock } = state()
  const action = planRoute(student.profile, student.routeProgress, { ...clock, blockers: student.blockers }).nextAction(60)
  if (action) logRouteAction(action)
}
const allSteps = Object.keys(checklist) as StudioBrief['checked']

describe('evidence-aware completion', () => {
  beforeEach(() => state().resetDemo())

  it('does not let Route finish stops that have no saved work', () => {
    changeTime(60)
    for (let i = 0; i < 4; i++) finishFromRoute()
    expect(state().student.routeProgress.completed.Prototype).toBeUndefined()
    expect(joinMentor('peer-mentor', 'sam')).toBe(false)
    expect(phaseEvidence(state().student, 'Prototype')).toMatchObject({ met: false, href: '/student/build' })
  })

  it('reopens launch when a checklist step is unchecked before the handoff, and locks it after', () => {
    savePrototype(studio().brief, '')
    recordObservation(simulatedExample('matching'))
    saveLaunch({ ...studio().brief, pitch: 'NightShift helps night workers study.', checked: allSteps })
    expect(state().student.routeProgress.completed.Launch).toBeDefined()
    saveLaunch({ ...studio().brief, checked: allSteps.slice(1) })
    expect(state().student.routeProgress.completed.Launch).toBeUndefined()
    expect(state().events.at(-1)).toMatchObject({ type: 'student.milestone.reopened', payload: { phase: 'Launch' } })
    expect(joinMentor('peer-mentor', 'sam')).toBe(false)
    saveLaunch({ ...studio().brief, checked: allSteps })
    expect(joinMentor('peer-mentor', 'sam')).toBe(true)
    expect(saveLaunch({ ...studio().brief, checked: [] })).toBe(false)
    expect(state().student.routeProgress.completed.Launch).toBeDefined()
  })

  it('records the Studio as the prototype method and makes the saved title canonical', () => {
    setZeroDollar(true)
    expect(state().student.route).toContain('prototype-studio')
    expect(savePrototype({ ...studio().brief, site: { ...studio().brief.site, title: 'Night Owls' } }, '')).toBe(true)
    expect(state().student.routeProgress.completed.Prototype?.variantId).toBe('prototype-studio')
    expect(state().student.project.name).toBe('Night Owls')
    saveStudioBrief({ ...studio().brief, site: { ...studio().brief.site, title: 'Draft rename' } })
    expect(state().student.project.name).toBe('Night Owls')
  })

  it('refuses a prototype with a malformed listing row', () => {
    const brief = studio().brief
    expect(savePrototype({ ...brief, site: { ...brief.site, listings: `${brief.site.listings}\nBroken | 25:00 | Math | Foothill | Online` } }, '')).toBe(false)
  })

  it('scopes feedback to the tested version so a simulated note can be reused on V2', () => {
    expect(recordObservation(simulatedExample('matching'))).toBe(false)
    savePrototype(studio().brief, '')
    expect(recordObservation(simulatedExample('matching'))).toBe(true)
    expect(recordObservation(simulatedExample('matching'))).toBe(false)
    savePrototype({ ...studio().brief, site: { ...studio().brief.site, promise: 'Late groups too.' } }, 'Named late starts.')
    expect(recordObservation(simulatedExample('matching'))).toBe(true)
    expect(studio().observations.map(({ version }) => version)).toEqual([1, 2])
  })

  it('publishes one persistent mentor offer, separate from delivery, that Campus and Mission can read', () => {
    expect(demoGiveForward()).toBe(true)
    const assignments = mentorAssignments(state(), 'foothill')
    expect(assignments).toEqual([expect.objectContaining({ mentorId: 'maya', nextStudentId: 'sam', nextStudentName: 'Sam', roleName: 'Peer mentor', workPath: '/student/portfolio', status: 'offered' })])
    expect(assignments[0].task).toContain('Name the problem')
    expect(state().cohort.find(({ id }) => id === 'maya')?.stage).toBe('attended')
    expect(state().student.mentorStatus).toBe('ready')
    expect(state().events.filter(({ type }) => type === 'student.mentor.joined')).toHaveLength(1)
    expect(mentorAssignments(state(), 'menlo')).toEqual([])
  })
})
