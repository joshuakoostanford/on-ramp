import { toolById } from '../../../data/tools'
import type { Tool } from '../../../data/tools'

export const studioHtml: Tool = { id: 'studio-html', name: 'Offline Studio templates', publicFree: true, relationship: 'public', freeAlternative: 'paper', phone: false, termsChecked: null, termsUrl: '',
  eligibility: 'Built into Student Studio. No account or payment.', limitations: 'The exported site runs locally. It does not share responses or host a public site.' }
export const offlineForm: Tool = { ...studioHtml, id: 'studio-form', name: 'Offline feedback worksheet', phone: true, limitations: 'Keep notes locally. The worksheet does not collect online responses.' }

const lookup = (id: string) => id === studioHtml.id ? studioHtml : id === offlineForm.id ? offlineForm : toolById(id.toLowerCase())

/** A `?tool=` link from search shows that tool; without one, the route's pick for the current stop. */
export function selectTool(requested: string | null, routePick: Tool) {
  if (!requested) return { tool: routePick, requested: null, found: true, fromSearch: false }
  const tool = lookup(requested)
  return { tool: tool ?? routePick, requested, found: Boolean(tool), fromSearch: Boolean(tool) && tool!.id !== routePick.id }
}
