import { describe, expect, it } from 'vitest'
import { exampleListings, generateSite, parseListings, templateNames } from './siteGenerator'
import type { SiteDraft, SiteTemplate } from './siteGenerator'

const draft: SiteDraft = { title: 'NightShift', audience: 'Night workers', promise: 'Study after work', template: 'matching', theme: 'access', listings: exampleListings('matching') }
describe('standalone site generator', () => {
  it('generates deterministic full documents and animates only when requested', () => {
    expect(generateSite(draft)).toBe(generateSite(draft))
    expect(generateSite(draft)).toContain('default-src')
    expect(generateSite(draft)).toMatch(/data:.*;base64,/)
    expect(generateSite(draft, true)).toContain('<body class="assemble">')
    expect(generateSite(draft)).toContain('<body>')
    expect(generateSite({ ...draft, theme: 'ignite' })).toContain('--dark:#2e251a')
  })

  it('renders an interaction and examples for every supported template', () => {
    for (const [template, action] of Object.entries({ matching: 'Join', directory: 'Save', event: 'Reserve', storefront: 'Add to basket' })) {
      const name = template as SiteTemplate
      const html = generateSite({ ...draft, template: name, listings: exampleListings(name) })
      expect(html).toContain(template === 'matching' ? 'name="shift"' : 'name="category"')
      expect(html).toContain(template === 'matching' ? 'The after-hours study line' : templateNames[name])
      expect(html).toContain(`"add":"${action}"`)
    }
  })

  it('rejects malformed entries and supports overnight starts', () => {
    expect(parseListings('matching', 'Late | 00:15 | Writing | Any campus | Online\nBroken | 24:00 | Math | Foothill | Online\nMissing | 22:00 | Math')).toEqual([
      { id: 'listing-0', title: 'Late', start: '00:15', subject: 'Writing', campus: 'Any campus', format: 'Online' },
    ])
    expect(parseListings('directory', 'A | Books | In the library\nMissing | Papers')).toEqual([
      { id: 'listing-0', title: 'A', category: 'Books', detail: 'In the library' },
    ])
  })

  it('keeps user content at the relevant text and data boundaries', () => {
    const tag = '</script><svg data-test="injected">'
    const html = generateSite({ ...draft, title: tag, promise: tag, listings: `${tag} | 00:15 | Other | Any campus | Online` })
    expect(html).not.toContain('<svg data-test=')
    expect(html).toContain('&lt;/script&gt;')
    expect(html).toContain('\\u003c/script>')
  })
})
