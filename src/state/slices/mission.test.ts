import { expect, it } from 'vitest'
import { campusSeed } from '../../data/seed'
import { summarize, workshopOffers } from '../../engine/allocator'
import { allocationState, campusLeadership, createMissionSlice, networkSignal, replicationRoutes } from './mission'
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

it('draws a Foothill replication from the supplied source, without claiming a workshop launch', () => {
  const event: AppEvent = {
    id: 'add', t: 0, type: 'campus.replication.station.added', source: 'campus',
    payload: { campusId: 'expansion-example', sourceId: 'foothill', name: 'Example', provenance: 'illustrative' },
  }
  expect(networkSignal(event, null)).toMatchObject({ label: 'Illustrative station added', campusId: 'expansion-example', sourceId: 'foothill', provenance: 'illustrative' })
  expect(replicationRoutes([event])).toEqual([['foothill', 'expansion-example']])
  expect(replicationRoutes([event, { ...event, payload: { campusId: 'expansion-example', sourceId: 'menlo', name: 'Example', provenance: 'illustrative' } }]))
    .toEqual([['menlo', 'expansion-example']])
})

it('only signals the final item transfer and names the incoming lead, not the workshop host', () => {
  const campus = campusSeed.find(({ id }) => id === 'foothill')!
  const event: AppEvent = {
    id: 'final-item', t: 273, type: 'campus.handoff.item.transferred', source: 'campus',
    payload: { campusId: 'foothill', successor: 'Jordan Patel', item: 'follow-up', continues: true },
  }
  const intermediate: AppEvent = { ...event, payload: { campusId: 'foothill', successor: 'Jordan Patel', item: 'intro', continues: false } }
  expect(networkSignal(intermediate, null)).toBeNull()
  expect(networkSignal(event, null)).toMatchObject({ label: 'Leadership handed off', campusId: 'foothill', successor: 'Jordan Patel' })
  const record = { lead: 'Avery Chen', graduateDay: 273, successor: 'Jordan Patel', received: ['intro'], items: [{ id: 'intro' }, { id: 'follow-up' }] }
  expect(campusLeadership(campus, [], 0).active).toBeNull()
  expect(campusLeadership(campus, [], 0, { ...record, successor: null }).active).toBe('Avery Chen')
  expect(campusLeadership(campus, [intermediate], 273, record).active).toBeNull()
  expect(campusLeadership(campus, [intermediate, event], 273, { ...record, received: ['intro', 'follow-up'] }))
    .toEqual({ active: 'Jordan Patel', outgoing: 'Avery Chen', successor: 'Jordan Patel' })
})

it('preserves both ends of a Student Studio mentor relationship', () => {
  const event: AppEvent = {
    id: 'mentor', t: 0, type: 'student.mentor.joined', source: 'student',
    payload: { studentId: 'maya', campusId: 'foothill', projectId: 'nightshift', role: 'peer-mentor', nextStudentId: 'sam', provenance: 'synthetic' },
  }
  expect(networkSignal(event, 'menlo')).toMatchObject({ campusId: 'foothill', studentId: 'maya', nextStudentId: 'sam', role: 'peer-mentor' })
})

it('records the credit-cut decision separately from later edits and clears it on restore', () => {
  const seed = createMissionSlice()
  const before = allocationState(seed.org, seed.mission, { type: 'optimize' })!
  const cut = allocationState(before.org, before.mission, { type: 'shock' })!
  const decision = cut.mission.cutPlan!
  expect(decision.before).toEqual(['csm', 'de-anza', 'foothill'])
  expect(decision.after).toEqual(['de-anza', 'west-valley'])
  expect(summarize(workshopOffers, decision.before).reach).toBe(124)
  expect(summarize(workshopOffers, decision.after).reach).toBe(57)
  const edited = allocationState(cut.org, cut.mission, { type: 'toggle', id: 'west-valley' })!
  expect(edited.mission.cutPlan).toEqual(decision)
  expect(allocationState(edited.org, edited.mission, { type: 'shock' })?.mission.cutPlan).toBeUndefined()
})
