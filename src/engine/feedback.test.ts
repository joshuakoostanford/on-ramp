import { describe, expect, it } from 'vitest'
import { synthesize, validationMaterials } from './feedback'
import type { Observation } from './feedback'

const note = (id: string, data: Partial<Observation> = {}): Observation => ({ id, text: id, impact: 2, theme: 'Timing', origin: 'recorded', day: 0, version: 1, ...data })

describe('validation rules', () => {
  it('threads project, audience, promise, problem and test plan into materials', () => {
    const material = validationMaterials({ title: 'NightShift', audience: 'Night workers', problem: 'Evening shifts', promise: 'Find a group', plan: 'Look for an overnight group' })
    expect(material.interview.join()).toMatch(/Evening shifts.*Night workers/)
    expect(material.usability.join()).toMatch(/NightShift.*Find a group.*overnight group/)
    expect(material.form[0]).toContain('NightShift')
  })

  it('ranks impact by distinct recorded confidence, with simulation alone capped at low', () => {
    const results = synthesize([
      note('primary'), note('duplicate', { text: ' PRIMARY ' }),
      note('another'), note('third'), note('cap'),
      note('fake', { impact: 3, origin: 'simulated' }), note('fake discovery', { impact: 3, origin: 'simulated', theme: 'Discovery' }),
    ])
    expect(results).toMatchObject([
      { theme: 'Timing', impact: 2, confidence: 3, score: 6, simulatedOnly: false },
      { theme: 'Discovery', impact: 3, confidence: 1, score: 3, simulatedOnly: true },
    ])
    expect(results[0].entries).toHaveLength(5)
    expect(results[0].experiment).toContain('midnight')
  })

  it('skips blank notes and consistently breaks ties by the theme order', () => {
    expect(synthesize([note('blank', { text: ' ' })])).toEqual([])
    expect(synthesize([note('timing'), note('discovery', { theme: 'Discovery' })]).map((item) => item.theme)).toEqual(['Discovery', 'Timing'])
  })
})
