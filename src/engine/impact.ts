export const stages = [
  { label: 'Attendance', definition: 'Checked in at a workshop.', intervention: 'Offer another time or a self-guided build route.' },
  { label: 'First project', definition: 'Made a prototype another person could try.', intervention: 'Reserve build time and hand out a starter template.' },
  { label: 'Continued building', definition: 'Logged another build session within the follow-up window.', intervention: 'Set a next step before students leave and follow up.' },
  { label: 'Validation', definition: 'Recorded feedback from someone the project is meant to help.', intervention: 'Pair each builder with a first tester.' },
  { label: 'Community contribution', definition: 'Left a reusable resource for the next workshop.', intervention: 'Turn a useful project note into a workshop handout.' },
  { label: 'Peer mentorship', definition: 'Held a support session for another builder.', intervention: 'Pair new mentors with experienced facilitators.' },
]

export const sample = {
  foothill: [48, 34, 22, 12, 7, 4],
  menlo: [32, 24, 14, 8, 5, 2],
} as const
export type SampleCampus = keyof typeof sample
export function flowReport(campus: string | null, liveStages: readonly number[]) {
  const example = campus === 'foothill' || campus === 'menlo' ? sample[campus] :
    campus === null ? sample.foothill.map((count, i) => count + sample.menlo[i]) : stages.map(() => 0)
  const totals = example.map((count, i) => count + liveStages.filter((stage) => stage >= i).length)
  return totals.map((count, i) => {
    const denominator = totals[i - 1] ?? totals[0]
    return { count, denominator, drop: denominator - count, conversion: denominator ? count / denominator : null }
  })
}

export const longitudinal = [
  { metric: '7-day continuation', synthetic: '46 / 80', target: '65%', basis: 'Attendees who logged a build by day seven', count: 46, base: 80 },
  { metric: '30-day continuation', synthetic: '36 / 80', target: '50%', basis: 'Attendees who logged a build by day thirty', count: 36, base: 80 },
  { metric: 'Project completion', synthetic: '24 / 58', target: '50%', basis: 'Project starters who shipped a usable version', count: 24, base: 58 },
  { metric: 'Student confidence', synthetic: '21 / 32', target: '75%', basis: 'Paired survey responses reporting higher confidence', count: 21, base: 32 },
  { metric: 'Project iteration', synthetic: '13 / 20', target: '70%', basis: 'Validated projects revised after feedback', count: 13, base: 20 },
  { metric: 'Mentor participation', synthetic: '6 / 12', target: '60%', basis: 'Contributors who held a peer support session', count: 6, base: 12 },
  { metric: 'Campus renewal', synthetic: '1 / 2', target: '100%', basis: 'Synthetic campus teams that renewed', count: 1, base: 2 },
]

export const theory = [
  { from: 'Resources', to: 'Activities', assumption: 'Staff, a room and working tools are available.', evidence: 'Menlo and Foothill workshops are documented.', measure: 'Compare sessions booked with sessions delivered.', pass: .8 },
  { from: 'Activities', to: 'Outputs', assumption: 'Participants get enough time to make a first version.', evidence: 'Completion counts are not documented.', measure: 'Count usable prototypes against the attendance roster.', pass: .7 },
  { from: 'Outputs', to: 'Outcomes', assumption: 'Students can return to their project after the session.', evidence: 'No measured longitudinal cohort is available.', measure: 'Record follow-up and feedback against the original cohort.', pass: .6 },
  { from: 'Outcomes', to: 'Long-term impact', assumption: 'A builder can teach a peer or prepare the next campus lead.', evidence: 'Foothill invited NGF back. Peer mentorship counts are not documented.', measure: 'Count mentoring sessions and campus renewals separately.', pass: .4 },
]
export function theoryReport(failed: readonly number[]) {
  return theory.reduce((counts, { pass }, i) => [...counts, failed.includes(i) ? 0 : Math.floor(counts[i] * pass)], [100])
}

export const multiplierDefaults = { mentors: 1, hours: 16, hoursPerBuilder: 2, kits: 2, hosts: 2 }
export type MultiplierInputs = typeof multiplierDefaults
export function modelMultiplier({ mentors, hours, hoursPerBuilder, kits, hosts }: MultiplierInputs) {
  const hoursAvailable = mentors * hours
  const capacity = Math.floor(hoursAvailable / Math.max(1, hoursPerBuilder))
  const candidateCampuses = Math.min(kits, hosts)
  const addedCampuses = Math.min(candidateCampuses, Math.floor(Math.max(0, capacity - 4) / 4))
  const builders = Math.min(capacity, (addedCampuses + 1) * 8)
  return { hoursAvailable, capacity, addedCampuses, builders, unusedCapacity: capacity - builders }
}
