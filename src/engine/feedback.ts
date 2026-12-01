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

const experiment: Record<Theme, string> = {
  Discovery: 'Ask someone to find the starting point without directions. Record the first thing they try.',
  Timing: 'Try a schedule that crosses midnight. Watch whether someone can find an option that fits.',
  Clarity: 'Change the label someone misread. Ask another person what they expect to happen before they select it.',
  Access: 'Repeat the main task on the device or with the access constraint your participant described.',
  Trust: 'Show what happens after the main action. Ask someone what they expect to share and with whom.',
}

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

/** Confidence counts distinct notes; recorded evidence can reach high, simulation alone stays low. */
export function synthesize(observations: Observation[]) {
  return themes.flatMap((theme) => {
    const entries = [...new Map(observations.filter((note) => note.theme === theme && note.text.trim())
      .sort((a, b) => b.impact - a.impact).map((note) => [`${note.origin}:${note.text.trim().toLowerCase()}`, note] as const).reverse()).values()]
    if (!entries.length) return []
    const recorded = entries.filter(({ origin }) => origin === 'recorded')
    const impact = Math.max(...(recorded.length ? recorded : entries).map((note) => note.impact))
    const confidence = Math.min(3, Math.max(1, recorded.length))
    return [{ theme, impact, confidence, score: impact * confidence, entries, experiment: experiment[theme], simulatedOnly: !recorded.length }]
  }).sort((a, b) => b.score - a.score || b.confidence - a.confidence || themes.indexOf(a.theme) - themes.indexOf(b.theme))
}
