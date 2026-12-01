export type Tool = {
  id: string
  name: string
  relationship: 'documented' | 'prospective' | 'public'
  freeAlternative: string | null
  eligibility: string
  limitations: string
  termsChecked: string | null
  termsUrl: string
  phone: boolean
  publicFree: boolean
}

export const tools: Tool[] = [
  { id: 'lovable', name: 'Lovable', relationship: 'documented', freeAlternative: 'google-forms',
    eligibility: 'NGF technology partner. A Lovable account is needed; any NGF credit is separate from the public plan.',
    limitations: 'AI builds use credits. Availability depends on the plan and account.',
    termsChecked: '2026-12-01', termsUrl: 'https://lovable.dev/pricing', phone: false, publicFree: false },
  { id: 'replit', name: 'Replit', relationship: 'prospective', freeAlternative: 'github-pages',
    eligibility: 'Public Starter plan with a Replit account. No NGF partnership is committed.',
    limitations: 'Free publishing and compute have limits. Check the plan before relying on it for hosting.',
    termsChecked: '2026-12-01', termsUrl: 'https://replit.com/pricing', phone: false, publicFree: true },
  { id: 'canva', name: 'Canva', relationship: 'prospective', freeAlternative: 'paper',
    eligibility: 'No NGF partnership is committed. Check eligibility directly with Canva.',
    limitations: 'Plan inclusions were not independently verified; not used as a route fallback.',
    termsChecked: null, termsUrl: 'https://www.canva.com/pricing/', phone: true, publicFree: false },
  { id: 'google-forms', name: 'Google Forms', relationship: 'public', freeAlternative: 'paper',
    eligibility: 'Create with a Google account. School accounts may restrict sharing.',
    limitations: 'Good for collecting responses; not a complete website or matching service.',
    termsChecked: '2026-12-01', termsUrl: 'https://support.google.com/docs/answer/6281888', phone: true, publicFree: true },
  { id: 'google-sheets', name: 'Google Sheets', relationship: 'public', freeAlternative: 'paper',
    eligibility: 'Create with a Google account. School accounts may restrict sharing.',
    limitations: 'Sharing a spreadsheet can expose responses; keep private information out of public sheets.',
    termsChecked: '2026-12-01', termsUrl: 'https://support.google.com/docs/answer/6000292', phone: true, publicFree: true },
  { id: 'figma', name: 'Figma', relationship: 'public', freeAlternative: 'paper',
    eligibility: 'Public Starter plan with a Figma account.',
    limitations: 'Free collaboration features are limited. Desktop is preferable for editing.',
    termsChecked: '2026-12-01', termsUrl: 'https://www.figma.com/pricing/', phone: false, publicFree: true },
  { id: 'github-pages', name: 'GitHub Pages', relationship: 'public', freeAlternative: 'paper',
    eligibility: 'Available for public repositories with a free GitHub account.',
    limitations: 'Static hosting only. Do not publish private content in a public repository.',
    termsChecked: '2026-12-01', termsUrl: 'https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages', phone: false, publicFree: true },
  { id: 'paper', name: 'Paper or device notes', relationship: 'public', freeAlternative: null,
    eligibility: 'No sign-in or credit needed.',
    limitations: 'Share the sketch or notes yourself.',
    termsChecked: null, termsUrl: '', phone: true, publicFree: true },
]

export const toolById = (id: string) => tools.find((tool) => tool.id === id)
