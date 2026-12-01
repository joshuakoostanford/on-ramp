import { describe, expect, it } from 'vitest'
import { campusSeed } from '../data/seed'
import { planExpansion, withExpansionWorkshop } from './replication'

const brief = { sourceId: 'foothill', target: ' New   Campus ', attendance: 25, focus: 'Test a paper prototype.' }

describe('campus replication', () => {
  it('creates an illustrative station without fabricating location, leadership or agreements', () => {
    const plan = planExpansion(campusSeed, brief)
    expect(plan?.station).toMatchObject({ name: 'New Campus', id: 'expansion-new-campus', status: 'illustrative-new', leader: null, locationVerified: false })
    expect(plan?.station).toMatchObject({ provenance: 'illustrative', workshops: [{
      title: 'Test a paper prototype workshop', status: 'planned', provenance: 'illustrative', detail: 'Illustrative plan from Foothill College. No workshop is confirmed.',
    }] })
    expect(plan?.curriculum.brief.objective).toBe(brief.focus)
    expect(plan?.resources.map(({ amount }) => amount)).toEqual([7, 25, 3])
    expect(plan?.outreach).toContain('Nothing is booked yet.')
    expect(plan?.timeline.length).toBeGreaterThan(0)
    expect(plan?.measurement.length).toBeGreaterThan(0)
  })

  it('updates a plan workshop in place without multiplying records', () => {
    const plan = planExpansion(campusSeed, brief)!
    const current = withExpansionWorkshop(plan.station, 'Repair check-in', plan.sourceName)
    expect(current.workshops).toHaveLength(1)
    expect(current.workshops[0]).toMatchObject({ id: plan.station.workshops[0].id, title: 'Repair check-in workshop' })
    expect(withExpansionWorkshop(current, 'Repair check-in', plan.sourceName)).toBe(current)
  })

  it('reuses a prospective station’s identity and rejects launched, planned or invalid stations', () => {
    expect(planExpansion(campusSeed, { ...brief, target: 'de anza college' })?.station).toMatchObject({ id: 'de-anza', locationVerified: true, status: 'illustrative-new' })
    for (const delta of [{ target: 'FOOTHILL COLLEGE' }, { target: 'Alvin College' }, { attendance: 0 }, { sourceId: 'de-anza' }, { focus: '' }]) {
      expect(planExpansion(campusSeed, { ...brief, ...delta })).toBeNull()
    }
  })

  it('handles ID collisions without merging different campus names', () => {
    const first = planExpansion(campusSeed, brief)!
    expect(planExpansion([...campusSeed, first.station], brief)).toBeNull()
    expect(planExpansion([...campusSeed, first.station], { ...brief, target: 'New-Campus' })?.station.id).toBe('expansion-new-campus-2')
  })
})
