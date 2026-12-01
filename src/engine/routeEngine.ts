import type { Category, Device, Experience, StudentBlocker, StudentProfile } from '../data/student'
import { toolById } from '../data/tools'

export const phases = ['Problem', 'Audience', 'Prototype', 'Validate', 'Pitch', 'Launch', 'Give'] as const
export type Phase = typeof phases[number]
type Variant = {
  id: string; label: string; minutes: number; requires: string[]; codeLevel: Experience; deviceNeeds: 'any' | 'computer'
  actions: [string, string, string]
}
type Milestone = { id: string; phase: Phase; prereqs: Phase[]; variants: Variant[] }
const variant = (
  id: string, label: string, minutes: number, actions: Variant['actions'], requires: string[] = [],
  codeLevel: Experience = 'none', deviceNeeds: Variant['deviceNeeds'] = 'any',
): Variant => ({ id, label, minutes, requires, codeLevel, deviceNeeds, actions })

export const milestoneGraph: Milestone[] = [
  { id: 'problem', phase: 'Problem', prereqs: [], variants: [
    variant('problem-note', 'Name the problem', 20, ['Write one sentence about what is hard.', 'Describe the last time the problem happened.', 'Write the problem, when it happens, and what people do now.']),
  ] },
  { id: 'audience', phase: 'Audience', prereqs: ['Problem'], variants: [
    variant('audience-note', 'Find your people', 20, ['Name one person affected.', 'Ask one person how they handle it today.', 'Write who you are building for and what you learned from them.']),
  ] },
  { id: 'prototype', phase: 'Prototype', prereqs: ['Audience'], variants: [
    variant('prototype-code', 'Code a first version', 60, ['Name the one action your page needs.', 'Build a static screen around that action.', 'Build a small page with one working interaction.'], ['replit'], 'code', 'computer'),
    variant('prototype-lovable', 'Build with Lovable', 30, ['Write a prompt for the first screen.', 'Turn the prompt into a draft and review one screen.', 'Use Lovable to make a draft someone can try.'], ['lovable'], 'none', 'computer'),
    variant('prototype-forms', 'Build with Google Forms', 30, ['Draft a question your form needs to ask.', 'Write the form’s title and first three questions.', 'Build a form and send yourself a test response.'], ['google-forms']),
    variant('prototype-figma', 'Draw it in Figma', 30, ['List the items on the opening screen.', 'Sketch how someone gets from the first screen to the next.', 'Draw a two-screen prototype and try following it.'], ['figma'], 'low', 'computer'),
    variant('prototype-paper', 'Sketch on paper', 20, ['Draw the first thing someone should see.', 'Sketch two steps a person would take to use it.', 'Sketch both screens and walk a person through them.']),
    variant('prototype-studio', 'Build in the Studio', 30, ['Write the problem, audience and promise in the brief.', 'Pick a site template and edit the sample listings.', 'Generate the site and try its main action.'], [], 'none', 'computer'),
  ] },
  { id: 'validate', phase: 'Validate', prereqs: ['Prototype'], variants: [
    variant('validate-interview', 'Ask one person to try it', 25, ['Write one thing you want to learn.', 'Send one person a specific question about the draft.', 'Watch a person try the draft, then write what surprised you.']),
    variant('validate-async', 'Ask for one reply', 20, ['Write a message with one yes-or-no question.', 'Send the draft with one question that can be answered in a message.', 'Record one reply or a follow-up you can send later.']),
  ] },
  { id: 'pitch', phase: 'Pitch', prereqs: ['Validate'], variants: [
    variant('pitch-note', 'Tell the story', 20, ['Finish the sentence: “I built this for…”', 'Record a rough 30-second explanation.', 'Write a short pitch using something you learned from feedback.']),
  ] },
  { id: 'launch', phase: 'Launch', prereqs: ['Pitch'], variants: [
    variant('launch-pages', 'Publish a static page', 45, ['Remove any private information from the draft.', 'Test the public entry page and its links.', 'Publish the public version and check the link on another device.'], ['github-pages'], 'code', 'computer'),
    variant('launch-share', 'Share a first version', 20, ['Choose the first person to send it to.', 'Draft a message with one clear request.', 'Send the prototype or sketch to the first people who need it.']),
  ] },
  { id: 'give', phase: 'Give', prereqs: ['Launch'], variants: [
    variant('give-note', 'Leave a trail', 20, ['Write one thing you would do differently.', 'Make a short note for someone starting the same project.', 'Share a short starter guide with a peer or campus lead.']),
  ] },
]

export const projectTemplates: Record<Category, { name: string; example: string; artifact: string }> = {
  campus: { name: 'Campus guide', example: 'Help new students find their first club meeting', artifact: 'A guide someone can try on their first week' },
  learning: { name: 'Learning companion', example: 'Share a plain-language guide to course resources', artifact: 'A short resource guide with one place to ask for help' },
  work: { name: 'Schedule match', example: 'Find study partners who work nights', artifact: 'A way to ask for and match availability' },
  environment: { name: 'Resource map', example: 'Map places to fix or reuse clothes', artifact: 'A simple map or directory people can add to' },
  local: { name: 'Neighborhood directory', example: 'Find nearby shops people can reach on foot', artifact: 'A short directory built with people who use it' },
}

export type RouteProgress = {
  completed: Partial<Record<Phase, { day: number; variantId: string }>>
  steps: Record<string, string[]>
  lastActiveDay: number
  recoveredDay?: number
}
export type RouteConstraints = { simDay: number; blockers?: StudentBlocker[] }
export type RouteStop = { id: string; phase: Phase | 'Recovery'; label: string; variant: Variant; done: boolean; ready: boolean }
export type RouteAction = { id: string; title: string; minutes: number; stop: RouteStop; finishes: boolean }
export type RoutePlan = { path: RouteStop[]; reasons: string[]; nextAction: (minutesAvailable: number) => RouteAction | null }

const experienceRank: Record<Experience, number> = { none: 0, low: 1, code: 2 }
const recovery = variant('recovery-reset', 'Pick back up', 15,
  ['Open your last note and write one thing you can do next.', 'Review what you made and pick the smallest useful step to try next.', 'Review what you made and pick the smallest useful step to try next.'])

export function planRoute(profile: StudentProfile, progress: RouteProgress, constraints: RouteConstraints): RoutePlan {
  const activeBlockers = constraints.blockers ?? []
  const device: Device = activeBlockers.includes('no-laptop') ? 'phone' : profile.device
  const unavailable = [...new Set([
    ...activeBlockers.includes('credits-expired') ? ['lovable'] : [],
    ...profile.zeroDollar ? profile.tools.filter((id) => !toolById(id)?.publicFree) : [],
  ])]
  const available = new Set(profile.tools.filter((id) => !unavailable.includes(id)))
  const fits = (option: Variant) => experienceRank[option.codeLevel] <= experienceRank[profile.experience] &&
    (option.deviceNeeds === 'any' || device !== 'phone') &&
    option.requires.every((id) => available.has(id) && (device !== 'phone' || toolById(id)?.phone))
  const reasons: string[] = []
  const path: RouteStop[] = []
  const remaining = new Map(milestoneGraph.map((stop) => [stop.phase, stop]))
  const ordered = new Set<Phase>()
  while (remaining.size) {
    const next = [...remaining.values()].find(({ prereqs }) => prereqs.every((phase) => ordered.has(phase)))
    if (!next) break
    remaining.delete(next.phase)
    ordered.add(next.phase)
    let chosen: Variant | undefined
    const completed = progress.completed[next.phase]
    if (completed) chosen = next.variants.find(({ id }) => id === completed.variantId)
    if (!chosen && next.phase === 'Validate') {
      chosen = next.variants[activeBlockers.includes('feedback') ? 1 : 0]
    }
    if (!chosen && next.phase === 'Prototype' && profile.zeroDollar) {
      chosen = next.variants.find((option) => option.id === 'prototype-studio' && fits(option))
    }
    if (!chosen && next.phase === 'Prototype' && unavailable.length) {
      const alternative = toolById('lovable')?.freeAlternative
      chosen = next.variants.find((option) => alternative && option.requires.includes(alternative) && fits(option))
    }
    if (!chosen && next.phase === 'Prototype' && profile.experience !== 'code') {
      const templateFit = profile.category === 'environment' ? 'prototype-figma' : profile.category === 'learning' ? 'prototype-forms' : null
      if (templateFit) chosen = next.variants.find((option) => option.id === templateFit && fits(option))
    }
    chosen ??= next.variants.find(fits)
    if (!chosen) continue
    path.push({ id: next.id, phase: next.phase, label: chosen.label, variant: chosen, done: Boolean(completed), ready: next.prereqs.every((phase) => Boolean(progress.completed[phase])) })
  }
  if (profile.experience === 'none') reasons.push('This route takes you from an idea to a first version without writing code.')
  if (device === 'phone') reasons.push('The next unfinished stops work on a phone or on paper, so you need not wait for a laptop.')
  const prototype = path.find(({ phase }) => phase === 'Prototype')
  if (profile.zeroDollar) reasons.push(prototype?.variant.id === 'prototype-studio' && !prototype.done
    ? 'Zero-Dollar Build is on. The prototype uses the offline Studio templates; no paid plan or credit is needed.'
    : 'Zero-Dollar Build is on. The remaining stops use free tools only.')
  if (activeBlockers.includes('credits-expired') && prototype && !prototype.done && prototype.variant.id !== 'prototype-studio') {
    reasons.push(prototype.variant.id === 'prototype-forms'
      ? 'Your Lovable credits ran out. Try a Google Form to test the idea without those credits.'
      : `Your Lovable credits ran out. ${prototype.label} to keep testing the idea.`)
  }
  if (activeBlockers.includes('feedback') && !progress.completed.Validate) reasons.push('Ask one person to reply to a short message. A meeting can wait.')
  const earliest = path.findIndex((stop) => !stop.done)
  const completedCount = path.filter(({ done }) => done).length
  const elapsed = Math.max(0, constraints.simDay - profile.startedDay)
  const expected = Math.min(phases.length, Math.floor(elapsed / (7 * 60 / Math.max(profile.minutesPerWeek, 1))))
  const lastKeepGoing = Math.max(profile.startedDay, progress.lastActiveDay, progress.recoveredDay ?? 0)
  if (earliest >= 0 && expected > completedCount && constraints.simDay - lastKeepGoing >= 4) {
    path.splice(earliest, 0, { id: recovery.id, phase: 'Recovery', label: recovery.label, variant: recovery, done: false, ready: true })
    reasons.unshift('It has been a while since the last step. Start with what you already made and choose one small thing to do next.')
  }
  const next = path.find((stop) => !stop.done && stop.ready)
  if (next && next.phase !== 'Recovery') {
    const context: Record<Phase, string> = {
      Problem: 'Name what is hard before you choose what to build.',
      Audience: 'Find someone who deals with the problem before you sketch a solution.',
      Prototype: `Your problem and audience are set. Build toward ${projectTemplates[profile.category].artifact.toLowerCase()}.`,
      Validate: 'You have a draft. Put it in front of one person before adding more.',
      Pitch: 'Tell the story now that you have feedback to show what changed.',
      Launch: 'You can explain the draft and what it does. Share it with the people it is for.',
      Give: 'You have tried this route. Leave the next student something they can use.',
    }
    reasons.unshift(context[next.phase])
  }
  if (!next) reasons.push(path.every(({ done }) => done) ? 'You finished every stop. Your notes can help the next student.' : 'Finish the previous stop before moving forward.')

  return {
    path, reasons,
    nextAction(minutesAvailable) {
      if (!next || !Number.isFinite(minutesAvailable) || minutesAvailable < 5) return null
      const { variant: picked } = next
      const steps = progress.steps[picked.id] ?? []
      const full = minutesAvailable >= picked.minutes
      if (full) return { id: `${picked.id}:full`, title: picked.actions[2], minutes: picked.minutes, stop: next, finishes: true }
      const block = minutesAvailable >= 15 && !steps.includes(`${picked.id}:15`) ? 15 : 5
      const id = `${picked.id}:${block}`
      return { id, title: steps.includes(id) ? 'Add one detail to your last note before you set it down.' : picked.actions[block === 5 ? 0 : 1], minutes: block, stop: next, finishes: false }
    },
  }
}
