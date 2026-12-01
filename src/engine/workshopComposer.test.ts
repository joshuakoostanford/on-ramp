import { describe, expect, it } from 'vitest'
import { clockDisplay, composeWorkshop, defaultBrief, workshopTimeline } from './workshopComposer'

describe('workshop composer', () => {
  it('fits modular stops to the requested duration across the supported range', () => {
    for (let duration = 20; duration <= 180; duration++) {
      const program = composeWorkshop({ ...defaultBrief, duration })
      const rows = workshopTimeline(program.modules)
      expect(rows[0].start).toBe(0)
      expect(rows.at(-1)?.end).toBe(duration)
      expect(rows.every((row, index) => row.minutes > 0 && (index === 0 || row.start === rows[index - 1].end))).toBe(true)
    }
  })

  it('adapts activities, materials and staffing context to the brief', () => {
    const program = composeWorkshop({ ...defaultBrief, experience: 'returning', attendance: 9, tools: ' Markers ', objective: ' Test a form ' })
    expect(program.modules[0].exercise).toBe('Test a form')
    expect(program.modules[1].exercise).toContain('current draft')
    expect(program.modules[2].materials).toBe('Markers')
    expect(program.modules[2].facilitator).toContain('3 tables')
    expect(program.followUp).toContain('check-in')
  })

  it('normalizes invalid inputs and derives offsets from edited modules', () => {
    const program = composeWorkshop({ ...defaultBrief, attendance: 121, duration: 2, objective: ' ', tools: '' })
    expect(program.brief).toMatchObject({ attendance: 120, duration: 20, objective: defaultBrief.objective, tools: 'Paper and pens' })
    expect(composeWorkshop({ ...defaultBrief, attendance: NaN, duration: 14.2 }).brief).toEqual(defaultBrief)
    program.modules[0].minutes = 15
    expect(workshopTimeline(program.modules)[1].start).toBe(15)
  })

  it('formats the countdown display', () => {
    expect(clockDisplay(605)).toBe('10:05')
    expect(clockDisplay(0)).toBe('00:00')
  })
})
