import { beforeEach, describe, expect, it } from 'vitest'
import { startMayaRoute } from '../../../state/studentActions'
import { joinMentor, projectStudio } from '../../../state/slices/student'
import { useOnRamp } from '../../../state/store'
import { demoFirstBuild, demoGiveForward } from './demo'

describe('Studio Demo Mode commands', () => {
  beforeEach(() => useOnRamp.getState().resetDemo())

  it('records a real build against the current route once', () => {
    expect(demoFirstBuild()).toBe(true)
    expect(demoFirstBuild()).toBe(false)
    const { student, events } = useOnRamp.getState()
    expect(projectStudio(student).iterations[0].site.title).toBe('NightShift')
    expect(student.routeProgress.completed.Prototype).toBeDefined()
    expect(events.map(({ type }) => type)).toEqual(['student.build.prototype.saved', 'student.milestone.completed'])
  })

  it('gates mentoring until launch and publishes one handoff for the other studios', () => {
    expect(joinMentor('peer-mentor', 'sam')).toBe(false)
    expect(demoGiveForward()).toBe(true)
    expect(demoGiveForward()).toBe(false)
    const { student, events } = useOnRamp.getState()
    const studio = projectStudio(student)
    expect(studio.observations[0].origin).toBe('simulated')
    expect(studio.iterations).toHaveLength(2)
    expect(student.routeProgress.completed.Give).toBeDefined()
    expect(student.mentorStatus).toBe('mentoring')
    expect(events.filter(({ type }) => type === 'student.mentor.joined')).toMatchObject([{
      source: 'student', payload: { studentId: 'maya', campusId: 'foothill', nextStudentId: 'sam', role: 'peer-mentor', provenance: 'synthetic' },
    }])
    startMayaRoute()
    expect(projectStudio(useOnRamp.getState().student).handoff).toBeUndefined()
  })
})
