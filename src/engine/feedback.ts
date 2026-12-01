import type { SiteTemplate } from './siteGenerator'

export type Theme = 'Discovery' | 'Timing' | 'Clarity' | 'Access' | 'Trust'
export const themes: Theme[] = ['Discovery', 'Timing', 'Clarity', 'Access', 'Trust']
export type Impact = 1 | 2 | 3
export type Observation = {
  id: string
  text: string
  theme: Theme
  impact: Impact
  origin: 'recorded' | 'simulated'
  day: number
  version: number
}
export type Assumption = { id: string; text: string; status: 'untested' | 'supported' | 'challenged' }
export type ValidationContext = { title: string; audience: string; promise: string; problem: string; plan: string }

const experiments: Record<Theme, Partial<Record<SiteTemplate, string>> & { any: string }> = {
  Discovery: { any: 'Ask someone to find the starting point without directions. Record the first thing they try.' },
  Timing: {
    any: 'Ask someone when they would use this. Check that the times shown match that moment.',
    matching: 'Set a shift that ends after 23:00. Watch whether someone finds a group that starts after midnight.',
    directory: 'Ask someone to find a resource open at the hour they are free. Note whether the hours were clear.',
    event: 'Ask someone to plan the evening around one session. Watch whether the start and end times are clear.',
    storefront: 'Ask someone when they could pick up an order. Check that the page tells them when it will be ready.',
  },
  Clarity: { any: 'Change the label someone misread. Ask another person what they expect to happen before they select it.' },
  Access: { any: 'Repeat the main task on the device or with the access constraint your participant described.' },
  Trust: {
    any: 'Show what happens after the main action. Ask someone what they expect to share and with whom.',
    storefront: 'Show the pickup request screen. Ask what they think happens to their order and their details.',
  },
}
export const experimentFor = (theme: Theme, template?: SiteTemplate) => (template && experiments[theme][template]) ?? experiments[theme].any

const examples: Record<SiteTemplate, Pick<Observation, 'text' | 'theme' | 'impact'>> = {
  matching: { text: 'The student missed the after-midnight group because they expected the filter to stop at midnight.', theme: 'Timing', impact: 3 },
  directory: { text: 'The student could not tell which resources were open after their 18:00 class.', theme: 'Timing', impact: 2 },
  event: { text: 'The student reserved two sessions and did not notice that they overlapped.', theme: 'Clarity', impact: 2 },
  storefront: { text: 'The student was unsure whether a pickup request meant they had already paid.', theme: 'Trust', impact: 3 },
}
/** A labeled practice note for the template under test. It never counts as recorded evidence. */
export const simulatedExample = (template: SiteTemplate) => ({ ...examples[template], origin: 'simulated' as const })

export function validationMaterials(context: ValidationContext) {
  const { title = '', audience = '', problem = '', promise = '', plan = '' } = context
  const project = title.trim() || 'your prototype'
  return {
    interview: [
      `Tell me about the last time you dealt with this problem: ${problem.trim() || 'what this project aims to change'}`,
      `What did you try first? What made it easier or harder for you or others in this audience: ${audience.trim() || 'the people you are designing for'}`,
      'What would make you choose your current workaround again?',
    ],
    usability: [
      `Open ${project}. Say what you think it helps you do before selecting anything.`,
      `Try the main action in a situation you know. Aim for this result: ${promise.trim() || 'the outcome described in the project brief'}`,
      'Tell me when you think you are done. Show me the screen that told you.',
      ...(plan.trim() ? [`Check the outcome from your validation plan: ${plan.trim()}`] : []),
    ],
    form: [
      `What did you try to do with ${project}?`,
      'Where did you stop, slow down, or go back?',
      'What did you expect to happen at that point?',
      'What would you change before using this again?',
    ],
  }
}

export const sameNote = (a: Pick<Observation, 'origin' | 'theme' | 'text' | 'version'>, b: Pick<Observation, 'origin' | 'theme' | 'text' | 'version'>) =>
  a.version === b.version && a.origin === b.origin && a.theme === b.theme && a.text.trim().toLowerCase() === b.text.trim().toLowerCase()

/**
 * Priority = impact × confidence for one tested version. Confidence counts distinct recorded notes (max 3);
 * simulation alone stays at 1. Evidence from other versions is ignored.
 */
export function synthesize(observations: Observation[], scope: { version?: number; template?: SiteTemplate } = {}) {
  const pool = observations.filter((note) => note.text.trim() && (scope.version === undefined || note.version === scope.version))
  return themes.flatMap((theme) => {
    const entries = [...new Map(pool.filter((note) => note.theme === theme)
      .sort((a, b) => b.impact - a.impact).map((note) => [`${note.version}:${note.origin}:${note.text.trim().toLowerCase()}`, note] as const).reverse()).values()]
    if (!entries.length) return []
    const recorded = entries.filter(({ origin }) => origin === 'recorded')
    const impact = Math.max(...(recorded.length ? recorded : entries).map((note) => note.impact))
    const confidence = Math.min(3, Math.max(1, recorded.length))
    return [{ theme, impact, confidence, score: impact * confidence, entries, experiment: experimentFor(theme, scope.template), simulatedOnly: !recorded.length }]
  }).sort((a, b) => b.score - a.score || b.confidence - a.confidence || themes.indexOf(a.theme) - themes.indexOf(b.theme))
}
