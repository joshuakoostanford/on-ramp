import face from '@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2?inline'
import css from '../generated-sites/site.css?raw'
import rules from '../generated-sites/match.js?raw'
import behavior from '../generated-sites/site.js?raw'
import { diagramPath } from '../ui/diagram'
import { nightDial } from '../generated-sites/nightDial'
import nightCss from '../generated-sites/night.css?raw'

export const templateNames = {
  matching: 'Community matching platform',
  directory: 'Resource directory',
  event: 'Event or workshop page',
  storefront: 'Small-business storefront',
} as const
export const themeNames = { access: 'Midnight blue', ignite: 'Burnished brass', community: 'Forest glass' } as const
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
type Resource = { id: string; title: string; category: string; where: string; open: string; close: string; detail: string }
type Session = { id: string; title: string; start: string; minutes: number; seats: number; bring: string }
type Product = { id: string; title: string; category: string; price: number; stock: number; detail: string }
/** A row saved before templates had their own fields. Shown as written; hours, times and prices stay unlisted. */
type Legacy = { id: string; title: string; category: string; detail: string; legacy: true }
export type Listing = Group | Resource | Session | Product | Legacy
export type ListingError = { line: number; message: string }

export const listingFormats: Record<SiteTemplate, string> = {
  matching: 'Group | start (24-hour) | subject | campus | format',
  directory: 'Resource | category | where | hours (09:00-17:00) | what it offers',
  event: 'Session | start (24-hour) | minutes | seats | what to bring',
  storefront: 'Product | category | price | in stock | description',
}
const examples: Record<SiteTemplate, string> = {
  matching: [
    'Library closing crew | 19:15 | Writing | Foothill | On campus',
    'After-shift algebra | 20:30 | Math | Foothill | Online',
    'Biology night table | 21:00 | Science | De Anza | On campus',
    'Last-call calculus | 22:30 | Math | De Anza | Online',
    'Midnight writing room | 00:15 | Writing | Any campus | Online',
  ].join('\n'),
  directory: [
    'Evening tutoring desk | Tutoring | Library, second floor | 17:00-21:00 | Drop-in help with math and writing.',
    'Student food pantry | Basic needs | Campus center | 11:00-19:00 | Groceries for enrolled students. Bring a student ID.',
    'Laptop loan | Technology | Library front desk | 08:00-20:00 | Borrow a laptop for up to a week.',
    'Peer support room | Wellbeing | Student services | 18:00-22:00 | Talk with a trained peer. No appointment.',
  ].join('\n'),
  event: [
    'Welcome and setup | 18:00 | 20 | 25 | A laptop or a notebook.',
    'Name the problem | 18:20 | 30 | 25 | One thing that is hard for you or someone you know.',
    'Build a first draft | 18:50 | 45 | 20 | Your problem sentence.',
    'Partner test | 19:20 | 25 | 12 | Your draft, open on any device.',
  ].join('\n'),
  storefront: [
    'Everyday tote | Carry | 18.00 | 6 | A sturdy reusable bag for the market.',
    'Pocket notebook | Paper | 6.50 | 12 | A compact ruled notebook.',
    'Weekly pad | Paper | 9.00 | 4 | A tear-off pad for planning the week.',
    'Canvas pouch | Carry | 12.00 | 0 | Fits pens, a charger and keys.',
  ].join('\n'),
}
const labels = {
  matching: { heading: 'Find a study group', item: 'groups', add: 'Join', remove: 'Leave', added: 'Joined', removed: 'Left', mine: 'Joined only' },
  directory: { heading: 'Browse resources', item: 'resources', add: 'Save', remove: 'Remove', added: 'Saved', removed: 'Removed', mine: 'Saved only' },
  event: { heading: 'Workshop timetable', item: 'sessions', add: 'Reserve a seat', remove: 'Release seat', added: 'Reserved', removed: 'Released', mine: 'Reserved only' },
  storefront: { heading: 'Shop catalog', item: 'products', add: 'Add to basket', remove: 'Remove one', added: 'Added', removed: 'Removed', mine: 'Basket only' },
} as const
const kickers: Record<SiteTemplate, string> = {
  matching: 'After hours', directory: 'Resource directory', event: 'Workshop timetable', storefront: 'Shop and pickup',
}
const themes: Record<SiteTheme, string> = {
  access: '--dark:#101b2c;--light:#eef3fa;--line:#afd7f5;--ignite:#cebca6;--action:#244c70;--paper:#f3f5f8;--white:#fff;--ink:#182737;--rule:#c0cbd6;--dark-rule:#37495b',
  ignite: '--dark:#2e251a;--light:#f4f5f0;--line:#c4a571;--ignite:#8db27a;--action:#694d2b;--paper:#faf4e9;--white:#fff;--ink:#241e17;--rule:#c9baa6;--dark-rule:#614f3b',
  community: '--dark:#183b2a;--light:#f4f5f0;--line:#cfdfc7;--ignite:#a88450;--action:#215242;--paper:#eef4eb;--white:#fff;--ink:#11271d;--rule:#bacbbc;--dark-rule:#4c6e5b',
}
const subjects = ['Math', 'Science', 'Writing', 'Other']
const campuses = ['Foothill', 'De Anza']
const formats = ['Online', 'On campus']
const time = /^([01]\d|2[0-3]):[0-5]\d$/
const whole = (value: string, min: number, max: number) => /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max

export const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!)
export const serializeInline = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')
export function exampleListings(template: SiteTemplate): string {
  return examples[template]
}

function parseLine(template: SiteTemplate, fields: string[], id: string): Listing | string {
  const [title, a = '', b = '', c = '', d = ''] = fields
  if (fields.length < 5 || fields.slice(0, 5).some((field) => !field)) return `needs 5 fields: ${listingFormats[template]}`
  if (template === 'matching') {
    if (!time.test(a)) return 'start time needs 24-hour format, like 21:30'
    return { id, title, start: a, subject: b, campus: c, format: d }
  }
  if (template === 'directory') {
    const [open = '', close = ''] = c.split('-').map((part) => part.trim())
    if (!time.test(open) || !time.test(close) || open === close) return 'hours need an opening and closing time, like 17:00-21:00'
    return { id, title, category: a, where: b, open, close, detail: d }
  }
  if (template === 'event') {
    if (!time.test(a)) return 'start time needs 24-hour format, like 18:30'
    if (!whole(b, 5, 480)) return 'length needs minutes between 5 and 480'
    if (!whole(c, 1, 500)) return 'seats need a whole number from 1 to 500'
    return { id, title, start: a, minutes: Number(b), seats: Number(c), bring: d }
  }
  if (!/^\d{1,5}(\.\d{1,2})?$/.test(b.replace(/^\$/, ''))) return 'price needs a number, like 12.50'
  if (!whole(c, 0, 999)) return 'stock needs a whole number from 0 to 999'
  return { id, title, category: a, price: Math.round(Number(b.replace(/^\$/, '')) * 100), stock: Number(c), detail: d }
}

export function parseListings(template: SiteTemplate, raw: string, options: { legacy?: boolean } = {}): { entries: Listing[]; errors: ListingError[] } {
  const entries: Listing[] = []
  const errors: ListingError[] = []
  raw.split(/\r?\n/).slice(0, 60).forEach((line, index) => {
    if (!line.trim()) return
    const fields = line.split('|').map((field) => field.trim())
    if (options.legacy && template !== 'matching' && fields.length === 3 && fields.every(Boolean)) {
      entries.push({ id: `listing-${index}`, title: fields[0], category: fields[1], detail: fields[2], legacy: true })
      return
    }
    const result = parseLine(template, fields, `listing-${index}`)
    if (typeof result === 'string') errors.push({ line: index + 1, message: result })
    else entries.push(result)
  })
  return { entries, errors }
}

const optionList = (items: string[]) => [...new Set(items)].map((item) => `<option>${escapeHtml(item)}</option>`).join('')
const select = (label: string, name: string, items: string[], first?: string) =>
  `<label>${label}<select name="${name}">${first ? `<option value="">${first}</option>` : ''}${optionList(items)}</select></label>`
const mainPath = diagramPath([[16, 152], [88, 152], [160, 80], [288, 80]], 12)
const upperPath = diagramPath([[112, 128], [184, 56], [256, 56], [280, 32]], 12)
const lowerPath = diagramPath([[88, 152], [160, 152], [216, 208], [288, 208]], 12)
export const sampleShift = '22:00'

function filtersFor(template: SiteTemplate, entries: Listing[], mine: string) {
  const show = select('Show', 'mine', [mine], 'All')
  if (template === 'matching') {
    const groups = entries as Group[]
    return `<label>Shift ends at<input type="time" name="shift" value="${sampleShift}"></label>
<label>Can start within<select name="within"><option value="1">1 hour</option><option value="2">2 hours</option><option value="4" selected>4 hours</option><option value="8">8 hours</option></select></label>
<details class="match-filters"><summary>Filters<span id="filter-count"></span></summary><div>${select('Subject', 'subject', [...subjects, ...groups.map(({ subject }) => subject)], 'All subjects')}${select('Campus', 'campus', [...campuses, ...groups.map(({ campus }) => campus)].filter((name) => name !== 'Any campus'), 'All campuses')}${select('Format', 'format', [...formats, ...groups.map(({ format }) => format)], 'Any format')}${show}</div></details>`
  }
  const categories = entries.flatMap((entry) => 'category' in entry ? [entry.category] : [])
  if (template === 'directory') return `${select('Category', 'category', categories, 'All categories')}<label>Open at<input type="time" name="open"></label>${show}`
  if (template === 'storefront') return `${select('Category', 'category', categories, 'All categories')}${show}`
  return show
}

export function generateSite(draft: SiteDraft, assemble = false, embedded = false): string {
  const title = escapeHtml(draft.title.trim() || 'Untitled project')
  const promise = escapeHtml(draft.promise.trim())
  const audience = escapeHtml(draft.audience.trim())
  const { template } = draft
  const matching = template === 'matching'
  const label = labels[template]
  const { entries } = parseListings(template, draft.listings, { legacy: true })
  const groups = entries as Group[]
  const create = matching ? `<dialog aria-labelledby="create-title"><h2 id="create-title">Start a study group</h2><form>
    <label>Group name<input name="title" required maxlength="72"></label><label>Start time<input type="time" name="start" required></label>
    ${select('Subject', 'subject', [...subjects, ...groups.map(({ subject }) => subject)])}${select('Campus', 'campus', [...campuses, 'Any campus', ...groups.map(({ campus }) => campus)])}${select('Format', 'format', [...formats, ...groups.map(({ format }) => format)])}
    <div><button type="button" class="action secondary" id="cancel-group">Cancel</button><button class="action" type="submit">Create and join</button></div>
    </form></dialog>` : ''
  const letter = escapeHtml(Array.from(draft.title.trim())[0]?.toUpperCase() || 'S')
  const kind = matching ? 'synthetic' : 'illustrative'
  const extra = matching ? '<button class="action" id="new-group" type="button">Start a group</button>'
    : template === 'storefront' ? '<button class="action" id="checkout" type="button" disabled>Request pickup</button>' : ''
  const bodyClass = [assemble && 'assemble', embedded && 'embedded'].filter(Boolean).join(' ')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; base-uri 'none'; form-action 'none'">
<title>${title}</title><style>@font-face{font-family:Overpass;src:url('${face}') format('woff2');font-weight:100 900;font-display:swap}:root{${themes[draft.theme]}}${css}${matching ? nightCss : ''}</style></head>
<body${bodyClass ? ` class="${bodyClass}"` : ''}>
${matching ? '' : `<header class="site-nav"><div class="wrap"><span class="brand"><b aria-hidden="true">${letter}</b><span>${title}</span></span><a class="micro" href="#board">Browse ${label.item} ↓</a></div></header>`}
<main><section class="hero"><div class="wrap"><div class="hero-copy"><span class="micro kicker">${kickers[template]}</span><h1${draft.title.trim().length > 26 ? ' class="long"' : ''}>${title}</h1>${promise ? `<p class="seed">${promise}</p>` : ''}</div>
${matching ? nightDial() : `<svg class="network" viewBox="0 0 306 232" aria-hidden="true"><path class="branch" pathLength="1" d="${upperPath}"/><path class="branch ignite" pathLength="1" d="${lowerPath}"/><path pathLength="1" d="${mainPath}"/><circle cx="16" cy="152" r="8"/><circle cx="88" cy="152" r="8"/><circle class="live" cx="288" cy="80" r="10"/><circle cx="280" cy="32" r="7"/><circle cx="288" cy="208" r="7"/></svg>`}</div></section>
<section id="board" class="board wrap" aria-labelledby="board-title"><div class="board-head"><h2 id="board-title">${label.heading}</h2>${matching ? extra : `<span class="micro">Sample data <span class="tag">${kind}</span></span>`}</div>
<div class="tools"><form id="filters" class="filters">${filtersFor(template, entries, label.mine)}</form>${matching ? '' : extra}</div>
${matching ? '<span class="sample-key">Synthetic listings · practice only</span>' : ''}
<div class="meta micro"><p id="result" aria-live="polite"></p><p id="status" role="status"></p></div>
<p id="summary" class="summary" hidden></p>
<ul class="rows"></ul><p class="empty" hidden>${matching ? 'No groups fit these filters. Try a longer wait or start a group.' : 'Nothing matches. Try another filter.'}</p></section></main>
${create}<footer><div class="wrap">${audience ? `<p>Made for ${audience}</p>` : ''}<p class="micro">Offline prototype / Changes last until you reload</p></div></footer>
<script type="application/json" id="site-data">${serializeInline({ template, labels: label, entries })}</script><script>${rules}\n${behavior}</script></body></html>`
}
