import { expect, it } from 'vitest'
import { networkSignal } from './mission'
import type { AppEvent } from '../store'

it('routes external events to the named campus and ignores unrelated milestones', () => {
  const event: AppEvent = { id: 'event', t: 0, type: 'student.milestone.completed', source: 'student', payload: { campusId: 'foothill', phase: 'Prototype' } }
  expect(networkSignal(event, 'menlo')).toEqual({ id: 'event', campusId: 'foothill', label: 'First prototype completed' })
  expect(networkSignal({ ...event, type: 'project.completed' }, 'menlo')?.label).toBe('Project completed')
  expect(networkSignal({ ...event, payload: { phase: 'Audience' } }, 'menlo')).toBeNull()
  expect(networkSignal({ ...event, type: 'mentor.joined', payload: null }, 'menlo')?.campusId).toBe('menlo')
  expect(networkSignal({ ...event, type: 'campus.launched', source: 'campus' }, null)?.label).toBe('Campus launched')
  expect(networkSignal({ ...event, type: 'campus.handoff.completed', source: 'campus' }, null)?.label).toBe('Leadership handed off')
  expect(networkSignal({ ...event, type: 'project.created' }, null)).toBeNull()
})
