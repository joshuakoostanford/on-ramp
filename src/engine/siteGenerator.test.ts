import { describe, expect, it } from 'vitest'
import rules from '../generated-sites/match.js?raw'
import { exampleListings, generateSite, parseListings, templateNames } from './siteGenerator'
import type { SiteDraft, SiteTemplate } from './siteGenerator'

type Group = { start: string; subject: string; campus: string; format: string }
type Filter = { subject: string; campus: string; format: string; shift: string; within: number }
const shipped = new Function(`${rules}; return { waitAfter, fitsGroup, isOpen, overlaps, waitLabel, money }`)() as {
  waitAfter: (start: string, end: string) => number
  fitsGroup: (group: Group, filter: Filter) => boolean
  isOpen: (resource: { open: string; close: string }, time: string) => boolean
  overlaps: (a: object, b: object) => boolean
  waitLabel: (minutes: number) => string
  money: (cents: number) => string
}
const draft: SiteDraft = { title: 'NightShift', audience: 'Night workers', promise: 'Study after work', template: 'matching', theme: 'access', listings: exampleListings('matching') }
const open: Filter = { subject: '', campus: '', format: '', shift: '', within: 4 }

describe('standalone site generator', () => {
  it('generates deterministic full documents and animates only when requested', () => {
    expect(generateSite(draft)).toBe(generateSite(draft))
    expect(generateSite(draft)).toContain('default-src')
    expect(generateSite(draft)).toMatch(/data:.*;base64,/)
    expect(generateSite(draft, true)).toContain('<body class="assemble">')
    expect(generateSite(draft)).toContain('<body>')
    expect(generateSite({ ...draft, theme: 'ignite' })).toContain('--dark:#2e251a')
    expect(generateSite(draft)).toContain('<p class="seed">Study after work</p>')
  })

  it('renders a domain action and valid examples for every supported template', () => {
    const cases: Record<SiteTemplate, [string, string]> = { matching: ['Join', 'name="shift"'], directory: ['Save', 'name="open"'], event: ['Reserve a seat', 'Workshop timetable'], storefront: ['Add to basket', 'id="checkout"'] }
    for (const [template, [action, control]] of Object.entries(cases)) {
      const name = template as SiteTemplate
      const html = generateSite({ ...draft, template: name, listings: exampleListings(name) })
      expect(parseListings(name, exampleListings(name)).errors).toEqual([])
      expect(html).toContain(control)
      if (name === 'matching') {
        expect(html).toContain('id="clock-hand"')
        expect(html).toContain('Synthetic listings')
        expect(html).toContain('<details class="match-filters">')
      }
      if (name === 'directory') expect(html).toContain(templateNames[name])
      expect(html).toContain(`"add":"${action}"`)
    }
  })

  it('flags each malformed row with its line instead of dropping it silently', () => {
    const { entries, errors } = parseListings('matching', 'Late | 00:15 | Writing | Any campus | Online\nBroken | 24:00 | Math | Foothill | Online\n\nMissing | 22:00 | Math')
    expect(entries).toEqual([{ id: 'listing-0', title: 'Late', start: '00:15', subject: 'Writing', campus: 'Any campus', format: 'Online' }])
    expect(errors.map(({ line }) => line)).toEqual([2, 4])
    expect(errors[0].message).toContain('24-hour')
    expect(parseListings('storefront', 'Tote | Carry | $18.5 | 3 | Bag').entries[0]).toMatchObject({ price: 1850, stock: 3 })
    expect(parseListings('event', 'Intro | 18:00 | 0 | 10 | Notes').errors[0].message).toContain('minutes')
    expect(parseListings('directory', 'Desk | Help | Library | 9-5 | Ask').errors[0].message).toContain('hours')
  })

  it('shows rows saved in the old three-field format as written, without inventing hours, times or prices', () => {
    for (const template of ['directory', 'event', 'storefront'] as const) {
      const old = 'Drop-in help | Peer support | Bring a question.\nStarter guide | Guide | Read the checklist.'
      expect(parseListings(template, old).entries).toEqual([])
      const { entries } = parseListings(template, old, { legacy: true })
      expect(entries).toEqual([
        { id: 'listing-0', title: 'Drop-in help', category: 'Peer support', detail: 'Bring a question.', legacy: true },
        { id: 'listing-1', title: 'Starter guide', category: 'Guide', detail: 'Read the checklist.', legacy: true },
      ])
      const html = generateSite({ ...draft, template, listings: old })
      expect(html).toContain('"legacy":true')
      expect(html).not.toMatch(/"(price|open|start)":/)
    }
    expect(parseListings('matching', 'A | B | C', { legacy: true }).errors).toHaveLength(1)
  })

  it('matches groups on a 24-hour service day and lets any-campus groups through a campus filter', () => {
    const midnight = { start: '00:15', subject: 'Writing', campus: 'Any campus', format: 'Online' }
    expect(shipped.waitAfter('00:15', '23:00')).toBe(75)
    expect(shipped.fitsGroup(midnight, { ...open, shift: '23:00', subject: 'Writing', format: 'Online', campus: 'Foothill' })).toBe(true)
    expect(shipped.fitsGroup({ ...midnight, start: '06:15' }, { ...open, shift: '05:45' })).toBe(true)
    expect(shipped.fitsGroup({ ...midnight, start: '19:15' }, { ...open, shift: '23:00' })).toBe(false)
    expect(shipped.fitsGroup({ ...midnight, campus: 'De Anza' }, { ...open, campus: 'Foothill' })).toBe(false)
    expect(shipped.waitLabel(75)).toBe('Starts 1 h 15 min after your shift')
  })

  it('applies opening hours, session overlap and prices in the shipped script', () => {
    expect(shipped.isOpen({ open: '22:00', close: '02:00' }, '01:00')).toBe(true)
    expect(shipped.isOpen({ open: '17:00', close: '21:00' }, '21:00')).toBe(false)
    expect(shipped.overlaps({ id: 'a', start: '18:50', minutes: 45 }, { id: 'b', start: '19:20', minutes: 25 })).toBe(true)
    expect(shipped.overlaps({ id: 'a', start: '18:00', minutes: 20 }, { id: 'b', start: '18:20', minutes: 30 })).toBe(false)
    expect(shipped.money(1850)).toBe('$18.50')
  })

  it('keeps user content at the relevant text and data boundaries', () => {
    const tag = '</script><svg data-test="injected">'
    const html = generateSite({ ...draft, title: tag, promise: tag, listings: `${tag} | 00:15 | Other | Any campus | Online` })
    expect(html).not.toContain('<svg data-test=')
    expect(html).toContain('&lt;/script&gt;')
    expect(html).toContain('\\u003c/script>')
  })
})
