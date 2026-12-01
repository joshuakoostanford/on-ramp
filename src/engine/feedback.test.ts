import { describe, expect, it } from 'vitest'
import { simulatedExample, synthesize, validationMaterials } from './feedback'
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
  })

  it('scopes priority to one tested version and fits the experiment to the template', () => {
    const notes = [note('v1 timing', { version: 1 }), note('v1 again', { version: 1 }), note('v2 clarity', { version: 2, theme: 'Clarity' })]
    expect(synthesize(notes, { version: 2 }).map(({ theme }) => theme)).toEqual(['Clarity'])
    expect(synthesize(notes, { version: 1 })[0]).toMatchObject({ theme: 'Timing', confidence: 2 })
    expect(synthesize([note('same', { version: 1 }), note('same', { version: 2 })])[0].entries).toHaveLength(2)
    expect(synthesize(notes, { version: 1, template: 'matching' })[0].experiment).toContain('midnight')
    expect(synthesize(notes, { version: 1, template: 'storefront' })[0].experiment).not.toContain('midnight')
    expect(simulatedExample('storefront')).toMatchObject({ origin: 'simulated', theme: 'Trust' })
  })

  it('skips blank notes and consistently breaks ties by the theme order', () => {
    expect(synthesize([note('blank', { text: ' ' })])).toEqual([])
    expect(synthesize([note('timing'), note('discovery', { theme: 'Discovery' })]).map((item) => item.theme)).toEqual(['Discovery', 'Timing'])
  })
})
