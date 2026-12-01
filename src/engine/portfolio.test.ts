import { describe, expect, it } from 'vitest'
import { composePortfolio, exportPortfolio } from './portfolio'
import type { PortfolioInput } from './portfolio'
import { exampleListings } from './siteGenerator'

const input: PortfolioInput = { author: 'Maya', provenance: 'synthetic', name: 'NightShift <student>', originalIdea: 'Study after work',
  problem: 'Late shifts', audience: 'Night workers', promise: 'Find a group', plan: 'Filter the board', pitch: 'Study after work', iterations: [], observations: [] }
const site = { title: 'NightShift', promise: input.promise, audience: input.audience, template: 'matching', theme: 'access', listings: exampleListings('matching') } as const

describe('portfolio narrative', () => {
  it('uses the latest saved artifact, versions, and skills supported by student work', () => {
    const versions = [{ number: 1, day: 0, decision: 'Built it', site }, { number: 2, day: 1, decision: 'Changed the label', site: { ...site, theme: 'ignite' as const } }]
    const practice = { id: 'fake', text: 'Practice note', origin: 'simulated', day: 1, version: 1, theme: 'Timing', impact: 2 } as const
    const narrative = composePortfolio({ ...input, observations: [practice], iterations: versions })
    expect(narrative.artifact).toBe(versions[1].site)
    expect(narrative.skills).toContain('Documenting design decisions')
    expect(narrative.skills).not.toContain('Feedback capture')
    expect(composePortfolio({ ...input, observations: [{ ...practice, origin: 'recorded' }] }).skills).toContain('Feedback capture')
  })

  it('exports escaped, printable paper artifacts and embeds the working site only in the full portfolio', () => {
    const source = { ...input, iterations: [{ number: 1, day: 0, decision: 'Built it', site }] }
    const standalone = exportPortfolio(source)
    const brief = exportPortfolio(source, true)
    expect(standalone).toContain('NightShift &lt;student&gt;')
    expect(standalone).toContain('sandbox="allow-scripts allow-forms"')
    expect(brief).toContain('@media print')
    expect(brief).toContain('Iteration timetable')
    expect(brief).not.toContain('<iframe')
  })
})
