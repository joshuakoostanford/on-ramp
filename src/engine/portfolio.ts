import { escapeHtml, generateSite } from './siteGenerator'
import type { SiteDraft } from './siteGenerator'
import { synthesize } from './feedback'
import type { Observation } from './feedback'

export type Iteration = { number: number; day: number; decision: string; site: SiteDraft }
export type PortfolioInput = {
  author: string
  provenance?: 'synthetic'
  name: string
  originalIdea: string
  problem: string
  audience: string
  promise: string
  plan: string
  pitch: string
  iterations: Iteration[]
  observations: Observation[]
}

export function composePortfolio(input: PortfolioInput) {
  const themes = synthesize(input.observations)
  const skills = [
    ...(input.problem.trim() && input.audience.trim() ? ['Problem framing'] : []),
    ...(input.iterations.length ? ['Prototype design'] : []),
    ...(input.observations.some(({ origin }) => origin === 'recorded') ? ['Feedback capture'] : []),
    ...(input.iterations.slice(1).some(({ decision }) => decision.trim()) ? ['Documenting design decisions'] : []),
    ...(input.pitch.trim() ? ['Project communication'] : []),
  ]
  return { ...input, themes, skills, artifact: input.iterations.at(-1)?.site }
}

const label = (kind: 'synthetic' | 'illustrative') => `<span class="tag">${kind}</span>`
const cell = (text: string) => escapeHtml(text)
export function exportPortfolio(input: PortfolioInput, brief = false) {
  const portfolio = composePortfolio(input)
  const kind = portfolio.provenance ?? 'illustrative'
  const table = (headings: string[], rows: string[][]) => `<table><thead><tr>${headings.map((heading) => `<th scope="col">${heading}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((value) => `<td>${value}</td>`).join('')}</tr>`).join('')}</tbody></table>`
  const notes = portfolio.observations.length ? `<h2>Feedback log</h2>${table(['Source', 'Observation'], portfolio.observations.map((entry) => [entry.origin === 'simulated' ? `Simulated ${label('synthetic')}` : 'Recorded', cell(entry.text)]))}` : ''
  const themes = portfolio.themes.length ? `<h2>Next experiment</h2><p>${cell(portfolio.themes[0].experiment)}${portfolio.themes[0].simulatedOnly ? ` ${label('synthetic')}` : ''}</p>` : ''
  const artifact = portfolio.artifact && !brief ? `<h2>Latest prototype</h2><iframe sandbox="allow-scripts allow-forms" title="${cell(portfolio.name)} prototype" srcdoc="${cell(generateSite(portfolio.artifact))}"></iframe>` : ''
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${cell(portfolio.name)} · ${brief ? 'Project brief' : 'Portfolio'}</title>
<style>
*{box-sizing:border-box}body{background:#e5ebdf;color:#0f1a13;font:1rem/1.55 system-ui,sans-serif;padding:32px;margin:0}
main{max-width:930px;margin:auto;background:#f4f5f0;padding:32px 40px;box-shadow:0 0 0 1px #b5c2b1}
header{margin:-32px -40px 27px;padding:24px 40px;background:#0e2a19;color:#f4f5f0;border-bottom:6px solid #8db27a;position:relative}
header:after{position:absolute;right:42px;top:28px;width:15px;height:15px;border-radius:50%;background:#e5ebdf;content:''}
h1,h2,p{margin:0}h1{font-size:clamp(2.5rem,7vw,4.6rem);line-height:1;letter-spacing:-.075em;overflow-wrap:anywhere}
h2{margin-top:22px;border-top:1px dashed #8ea08a;padding-top:12px;letter-spacing:-.035em;break-after:avoid}
p+p{margin-top:.45rem}.mono,.tag,th{font:700 .76rem ui-monospace,monospace;text-transform:uppercase;letter-spacing:.075em}
.tag{display:inline-block;border:1px solid currentColor;padding:.15em .35em;white-space:nowrap;margin-left:.22em}
table{width:100%;border-collapse:collapse;margin-top:7px;text-align:left}tr{border-bottom:1px solid #abbba8;break-inside:avoid}th,td{padding:8px}
iframe{width:100%;height:570px;border:1px solid #abbba8;margin-top:8px}
@media print{body{padding:0;background:white}main{box-shadow:none;padding:0;background:white}header{margin:0 0 18px;padding:0 0 12px;background:white;color:#0f1a13}iframe,header:after{display:none}}
</style><body><main><header><p class="mono">ON-RAMP / Ticket ${brief ? 'BRF' : 'PORT'}-${cell(portfolio.name.replace(/[^a-z\d]/gi, '').slice(0, 12).toUpperCase() || 'PROJECT')} ${portfolio.provenance ? label(kind) : ''}</p>
<h1>${cell(portfolio.name)}</h1><p>${cell(portfolio.author)} / ${brief ? 'Project brief' : 'Living portfolio'}</p></header>
<h2>Original idea</h2><p>${cell(portfolio.originalIdea || 'No original idea recorded yet.')}</p>
<h2>Project brief</h2>${table(['Field', 'Notes'], [['Problem', portfolio.problem], ['Audience', portfolio.audience], ['Value proposition', portfolio.promise], ['Validation plan', portfolio.plan], ['Pitch', portfolio.pitch]].filter(([, value]) => value.trim()).map(([field, value]) => [field, cell(value)]))}
<h2>Iteration timetable</h2>${portfolio.iterations.length ? table(['Version', 'Decision'], portfolio.iterations.map((entry) => [`V${entry.number} ${label(kind)}`, cell(entry.decision)])) : '<p>No versions saved yet.</p>'}
${notes}${themes}${portfolio.skills.length ? `<h2>Skills demonstrated in the Studio</h2><p>${cell(portfolio.skills.join(' / '))}</p>` : ''}${artifact}</main></body></html>`
}
