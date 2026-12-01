import face from '@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2?inline'
import css from '../generated-sites/site.css?raw'
import behavior from '../generated-sites/site.js?raw'
import { diagramPath } from '../ui/diagram'

export const templateNames = {
  matching: 'Community matching platform',
  directory: 'Resource directory',
  event: 'Event or workshop page',
  storefront: 'Small-business storefront',
} as const
export const themeNames = { access: 'Access sage', ignite: 'Ignite tan', community: 'Community green' } as const
export type SiteTemplate = keyof typeof templateNames
export type SiteTheme = keyof typeof themeNames
export type SiteDraft = {
  title: string
  promise: string
  audience: string
  template: SiteTemplate
  theme: SiteTheme
  listings: string
}
type Group = { id: string; title: string; start: string; subject: string; campus: string; format: string }
type Listing = { id: string; title: string; category: string; detail: string }

const themes: Record<SiteTheme, string> = {
  access: '--dark:#0e2a19;--light:#f4f5f0;--line:#8db27a;--ignite:#a88450;--action:#2e5b3c;--paper:#f4f5f0;--white:#fff;--ink:#0f1a13;--rule:#bdc9ba;--dark-rule:#3b5442',
  ignite: '--dark:#2e251a;--light:#f4f5f0;--line:#c4a571;--ignite:#8db27a;--action:#694d2b;--paper:#faf4e9;--white:#fff;--ink:#241e17;--rule:#c9baa6;--dark-rule:#614f3b',
  community: '--dark:#183b2a;--light:#f4f5f0;--line:#cfdfc7;--ignite:#a88450;--action:#215242;--paper:#eef4eb;--white:#fff;--ink:#11271d;--rule:#bacbbc;--dark-rule:#4c6e5b',
}
const groupSamples = [
  ['Library closing crew', '19:15', 'Writing', 'Foothill', 'On campus'],
  ['After-shift algebra', '20:30', 'Math', 'Foothill', 'Online'],
  ['Biology night table', '21:00', 'Science', 'De Anza', 'On campus'],
  ['Last-call calculus', '22:30', 'Math', 'De Anza', 'Online'],
  ['Midnight writing room', '00:15', 'Writing', 'Any campus', 'Online'],
]
const matchingFallback = groupSamples.map((group) => group.join(' | ')).join('\n')
const generic = {
  directory: { heading: 'Browse resources', item: 'resources', add: 'Save', remove: 'Unsave', added: 'Saved', removed: 'Removed', mine: 'Saved only',
    samples: 'Drop-in help | Peer support | Bring a question and work through it with a peer.\nStarter guide | Guide | Read the checklist before your first visit.\nCommunity desk | Peer support | Find the right person to ask.' },
  event: { heading: 'Workshop timetable', item: 'sessions', add: 'Reserve', remove: 'Release', added: 'Reserved', removed: 'Released', mine: 'Reserved only',
    samples: 'Welcome and setup | Opening | Bring a notebook or open your notes app.\nMake a first draft | Workshop | Work on your own idea and compare drafts.\nOpen studio | Workshop | Test one interaction with a partner.' },
  storefront: { heading: 'Shop catalog', item: 'products', add: 'Add to basket', remove: 'Remove', added: 'Added', removed: 'Removed', mine: 'Basket only',
    samples: 'Everyday tote | Carry | A sturdy reusable bag for the market.\nPocket notebook | Paper | A compact ruled notebook.\nWeekly pad | Paper | A tear-off pad for planning the week.' },
} as const
const matchLabels = { heading: 'Find a study group', item: 'groups', add: 'Join', remove: 'Leave', added: 'Joined', removed: 'Left', mine: 'Joined only' }
const subjects = ['Math', 'Science', 'Writing', 'Other']
const campuses = ['Foothill', 'De Anza', 'Any campus']
const formats = ['Online', 'On campus']

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
export const serializeInline = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')
export function exampleListings(template: SiteTemplate): string {
  return template === 'matching' ? matchingFallback : generic[template].samples
}
export function parseListings(template: SiteTemplate, raw: string): (Group | Listing)[] {
  return raw.split(/\r?\n/).slice(0, 60).flatMap<Group | Listing>((line, index) => {
    const [title, first, second, third, fourth] = line.split('|').map((field) => field.trim())
    if (!title || !first || !second) return []
    const id = `listing-${index}`
    if (template !== 'matching') return [{ id, title, category: first, detail: second }]
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(first) || !third || !fourth) return []
    return [{ id, title, start: first, subject: second, campus: third, format: fourth }]
  })
}
const optionList = (items: string[]) => [...new Set(items)].map((item) => `<option>${escapeHtml(item)}</option>`).join('')
const select = (label: string, name: string, items: string[], first?: string) =>
  `<label>${label}<select name="${name}">${first ? `<option value="">${first}</option>` : ''}${optionList(items)}</select></label>`
const mainPath = diagramPath([[16, 152], [88, 152], [160, 80], [288, 80]], 12)
const upperPath = diagramPath([[112, 128], [184, 56], [256, 56], [280, 32]], 12)
const lowerPath = diagramPath([[88, 152], [160, 152], [216, 208], [288, 208]], 12)

export function generateSite(draft: SiteDraft, assemble = false, embedded = false): string {
  const title = escapeHtml(draft.title.trim() || 'Untitled project')
  const promise = escapeHtml(draft.promise.trim())
  const audience = escapeHtml(draft.audience.trim())
  const matching = draft.template === 'matching'
  const labels = draft.template === 'matching' ? matchLabels : generic[draft.template]
  const listings = parseListings(draft.template, draft.listings)
  const groups = listings.filter((entry): entry is Group => 'start' in entry)
  const categories = listings.flatMap((entry) => 'category' in entry ? [entry.category] : [])
  const subjectOptions = [...subjects, ...groups.map(({ subject }) => subject)]
  const campusOptions = [...campuses, ...groups.map(({ campus }) => campus)]
  const formatOptions = [...formats, ...groups.map(({ format }) => format)]
  const filters = matching ? `<label>Shift ends after<input type="time" name="shift" aria-label="Shift end time"></label>
    ${select('Subject', 'subject', subjectOptions, 'All subjects')}${select('Campus', 'campus', campusOptions, 'All campuses')}${select('Format', 'format', formatOptions, 'Any format')}`
    : select('Category', 'category', categories, 'All categories')
  const create = matching ? `<dialog aria-labelledby="create-title"><h2 id="create-title">Start a study group</h2><form>
    <label>Group name<input name="title" required maxlength="72"></label><label>Start time<input type="time" name="start" required></label>
    ${select('Subject', 'subject', subjectOptions)}${select('Campus', 'campus', campusOptions)}${select('Format', 'format', formatOptions)}
    <div><button type="button" class="action secondary" id="cancel-group">Cancel</button><button class="action" type="submit">Create and join</button></div>
    </form></dialog>` : ''
  const letter = escapeHtml(Array.from(draft.title.trim())[0]?.toUpperCase() || 'S')
  const kind = matching ? 'synthetic' : 'illustrative'
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
<title>${title}</title><style>@font-face{font-family:Overpass;src:url('${face}') format('woff2');font-weight:100 900;font-display:swap}:root{${themes[draft.theme]}}${css}</style></head>
<body${assemble || embedded ? ` class="${[assemble && 'assemble', embedded && 'embedded'].filter(Boolean).join(' ')}"` : ''}>
<header class="site-nav"><div class="wrap"><span class="brand"><b aria-hidden="true">${letter}</b>${title}</span><a class="micro" href="#board">${matching ? 'Group timetable' : 'Browse ' + labels.item} ↓</a></div></header>
<main><section class="hero"><div class="wrap"><div class="hero-copy"><span class="micro">${matching ? 'The after-hours study line' : templateNames[draft.template]}</span><h1>${title}</h1>${promise ? `<p>${promise}</p>` : ''}</div>
<svg class="network" viewBox="0 0 306 232" aria-hidden="true"><path class="branch" pathLength="1" d="${upperPath}"/><path class="branch ignite" pathLength="1" d="${lowerPath}"/><path pathLength="1" d="${mainPath}"/><circle cx="16" cy="152" r="8"/><circle cx="88" cy="152" r="8"/><circle class="live" cx="288" cy="80" r="10"/><circle cx="280" cy="32" r="7"/><circle cx="288" cy="208" r="7"/>
${matching ? '<text x="16" y="181">SHIFT ENDS</text><text x="288" y="108" text-anchor="end">STUDY STARTS</text>' : ''}</svg></div></section>
<section id="board" class="board wrap" aria-labelledby="board-title"><div class="board-head"><h2 id="board-title">${labels.heading}</h2><span class="micro">Sample data <span class="tag">${kind}</span></span></div>
<div class="tools"><form id="filters" class="filters">${filters}${select('Show', 'mine', [labels.mine], 'All')}</form>
${matching ? '<button class="action" id="new-group" type="button">Start a group</button>' : ''}</div>
<div class="meta micro"><p id="result" aria-live="polite"></p><p id="status" role="status"></p></div>
<ul class="rows"></ul><p class="empty" hidden>${matching ? 'No groups fit these filters. Try another shift time or start a group.' : 'No listings match. Try another filter.'}</p></section></main>
${create}<footer><div class="wrap">${audience ? `<p>Made for ${audience}</p>` : ''}<p class="micro">Offline prototype / Changes last until you reload</p></div></footer>
<script type="application/json" id="site-data">${serializeInline({ matching, labels, groups: listings })}</script><script>${behavior}</script></body></html>`
}
