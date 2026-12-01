import { beforeEach, describe, expect, it } from 'vitest'
import { useOnRamp } from './store'

beforeEach(() => useOnRamp.getState().resetDemo())

describe('shared state', () => {
  it('records mutations with simulation time and exports data without actions', () => {
    const { advance, emit, exportState } = useOnRamp.getState()
    advance(3, 'simulator')
    emit('project.created', 'student', { name: 'NightShift' })
    const data = JSON.parse(exportState())
    expect(data.clock.simDay).toBe(3)
    expect(data.events).toMatchObject([
      { t: 3, source: 'simulator', type: 'clock.advanced', payload: { days: 3 } },
      { t: 3, source: 'student', type: 'project.created', payload: { name: 'NightShift' } },
    ])
    expect(data.events[0].id).not.toBe(data.events[1].id)
    expect(data).not.toHaveProperty('emit')
  })

  it('resets the event log and restores the seed slices', () => {
    useOnRamp.getState().commit('act.next', 'present', null, () => ({ demo: { actIndex: 3 } }))
    useOnRamp.getState().resetDemo()
    expect(useOnRamp.getState().events).toEqual([])
    expect(useOnRamp.getState().demo.actIndex).toBe(0)
    expect(useOnRamp.getState().campuses.find((campus) => campus.id === 'alvin')).toMatchObject({
      locationVerified: false, status: 'planned', lat: null, lon: null,
    })
  })

  it('does not log invalid or empty clock advances', () => {
    for (const days of [0, -1, 1.5, Infinity, NaN]) useOnRamp.getState().advance(days)
    expect(useOnRamp.getState().clock.simDay).toBe(0)
    expect(useOnRamp.getState().events).toEqual([])
  })
})
