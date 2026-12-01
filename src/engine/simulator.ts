import { financialBaseline } from '../data/financials'
import type { Campus } from '../data/seed'

export const worldIds = ['baseline', 'onRamp'] as const
export type World = typeof worldIds[number]
export const worldNames: Record<World, string> = {
  baseline: 'Without sustained infrastructure',
  onRamp: 'With On-Ramp',
}

type Field = { key: string; label: string; initial: number; min: number; max: number; step: number; unit?: string }
export const sharedFields = [
  { key: 'seed', label: 'Simulation seed', initial: 133, min: 0, max: 999999, step: 1 },
  { key: 'workshops', label: 'Workshops per campus per month', initial: 1, min: 0, max: 4, step: 1 },
  { key: 'summer', label: 'Summer workshop demand', initial: 25, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'seats', label: 'Seats per workshop', initial: financialBaseline.slotsPerWorkshop, min: 0, max: 100, step: 1 },
  { key: 'attendance', label: 'Seats filled', initial: 80, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'firstProject', label: 'Attendees who start a project', initial: 55, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'volunteers', label: 'Local volunteer hours per month', initial: 50, min: 0, max: 400, step: 1 },
  { key: 'teamHours', label: 'Monthly hours per founding team member', initial: 8, min: 0, max: 60, step: 1 },
  { key: 'deliveryHours', label: 'Volunteer hours per workshop', initial: 24, min: 1, max: 100, step: 1 },
  { key: 'openingHours', label: 'Volunteer hours to open a campus', initial: 28, min: 1, max: 200, step: 1 },
  { key: 'startingMentors', label: 'Mentors at the start', initial: 2, min: 0, max: 100, step: 1 },
  { key: 'mentorCapacity', label: 'Students supported per mentor per month', initial: 5, min: 0, max: 100, step: 1 },
  { key: 'unsupportedFollowUp', label: 'Follow-up rate without a mentor slot', initial: 35, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'vacantFollowUp', label: 'Follow-up reach at a campus with no lead', initial: 50, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'notesForKit', label: 'Shared notes needed for full documentation', initial: 5, min: 1, max: 50, step: 1 },
  { key: 'practice', label: 'Readiness gap closed by a documented workshop', initial: 25, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'leadTenure', label: 'Campus convener tenure (academic years)', initial: 2, min: 1, max: 4, step: 1 },
  { key: 'openingRate', label: 'Monthly opening chance if capacity allows', initial: 8, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'grants', label: 'Annual grant cash', initial: financialBaseline.revenue.grants, min: 0, max: 50000, step: 1, unit: '$' },
  { key: 'sponsorship', label: 'Annual corporate sponsorship cash', initial: financialBaseline.revenue.corporate, min: 0, max: 50000, step: 1, unit: '$' },
  { key: 'donations', label: 'Annual individual donations', initial: financialBaseline.revenue.individual, min: 0, max: 50000, step: 1, unit: '$' },
  { key: 'overhead', label: 'Annual cash overhead', initial: financialBaseline.expenses.followUpTools + financialBaseline.expenses.managementAndGeneral + financialBaseline.expenses.fundraising, min: 0, max: 50000, step: 1, unit: '$' },
  { key: 'workshopCash', label: 'Cash per workshop', initial: financialBaseline.suppliesPerWorkshop + financialBaseline.travelPerWorkshop, min: 0, max: 5000, step: 1, unit: '$' },
  { key: 'credits', label: 'Annual in-kind credit pool', initial: financialBaseline.revenue.inKindCredits, min: 0, max: 50000, step: 1, unit: '$' },
  { key: 'creditCost', label: 'In-kind credits per first project', initial: 20, min: 0, max: 500, step: 1, unit: '$' },
] as const satisfies readonly Field[]

export const infrastructureFields = [
  { key: 'followUp', label: 'Follow-up effectiveness', initial: 0, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'mentorConversion', label: 'Continuing builders who become mentors', initial: 0, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'readiness', label: 'Starting campus handover readiness', initial: 0, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'documentation', label: 'Workshop knowledge captured', initial: 0, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'retention', label: 'Documented knowledge kept at handover', initial: 0, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'reuse', label: 'Delivery hours saved by a full curriculum', initial: 0, min: 0, max: 75, step: 1, unit: '%' },
  { key: 'repeat', label: 'Campus repeat workshop chance', initial: 0, min: 0, max: 100, step: 1, unit: '%' },
] as const satisfies readonly Field[]

export type FinanceBaseline = typeof financialBaseline
type SharedKey = typeof sharedFields[number]['key']
type InfrastructureKey = typeof infrastructureFields[number]['key']
export type Assumptions = Record<SharedKey, number> & Record<World, Record<InfrastructureKey, number>>
export type AssumptionOverrides = Partial<Record<SharedKey, number>> & Partial<Record<World, Partial<Record<InfrastructureKey, number>>>>
export const sharedDefaults = (finance: FinanceBaseline = financialBaseline) => ({
  ...Object.fromEntries(sharedFields.map(({ key, initial }) => [key, initial])) as Record<SharedKey, number>,
  seats: finance.slotsPerWorkshop,
  grants: finance.revenue.grants, sponsorship: finance.revenue.corporate, donations: finance.revenue.individual,
  overhead: finance.expenses.followUpTools + finance.expenses.managementAndGeneral + finance.expenses.fundraising,
  workshopCash: finance.suppliesPerWorkshop + finance.travelPerWorkshop, credits: finance.revenue.inKindCredits,
})
export const infrastructureDefaults: Record<World, Record<InfrastructureKey, number>> = {
  baseline: { followUp: 24, mentorConversion: 5, readiness: 21, documentation: 20, retention: 40, reuse: 0, repeat: 62 },
  onRamp: { followUp: 66, mentorConversion: 14, readiness: 55, documentation: 70, retention: 88, reuse: 34, repeat: 87 },
}
export function resolveAssumptions(overrides: AssumptionOverrides = {}, finance?: FinanceBaseline): Assumptions {
  const shared = sharedDefaults(finance)
  for (const field of sharedFields) shared[field.key] = bound(overrides[field.key], shared[field.key], field.min, field.max)
  const infrastructure = (world: World) => {
    const defaults = { ...infrastructureDefaults[world] }
    for (const field of infrastructureFields) defaults[field.key] = bound(overrides[world]?.[field.key], defaults[field.key], field.min, field.max)
    return defaults
  }
  return { ...shared, baseline: infrastructure('baseline'), onRamp: infrastructure('onRamp') }
}

export const MAX_MONTH = 36
const DAY = 86_400_000
const START = Date.UTC(2026, 10, 1)
export const horizons = [
  { month: 0, label: 'Today' }, { month: 1, label: '30 days' }, { month: 2, label: 'Next quarter' },
  { month: 10, label: 'Next academic year' }, { month: MAX_MONTH, label: 'Three years' },
] as const
export const teamDepartures = [
  { month: 7, people: ['John Salvi'] },
  { month: 19, people: ['Joshua Koo', 'Callen Bronson', 'Wiley Kendall'] },
] as const

export function academicDate(month: number) {
  const date = new Date(Date.UTC(2026, 10 + month, 1))
  const calendarMonth = date.getUTCMonth()
  const term = calendarMonth < 3 ? 'Winter' : calendarMonth < 6 ? 'Spring' : calendarMonth < 8 ? 'Summer' : 'Autumn'
  return { date, term, day: (date.getTime() - START) / DAY, calendarMonth }
}

export const leverDefinitions = {
  successor: { label: 'Assign successor', campus: true },
  followUp: { label: 'Raise follow-up effectiveness', value: { label: 'Minimum follow-up %', initial: 80, min: 0, max: 100 } },
  mentor: { label: 'Add mentor', value: { label: 'Mentors to add', initial: 1, min: 1, max: 100 } },
  sponsor: { label: 'Lose sponsor', value: { label: 'Annual sponsor cash lost ($)', initial: 5000, min: 1, max: 50000 } },
  campus: { label: 'Open campus', campus: true },
  volunteer: { label: 'Change volunteer capacity', value: { label: 'Local hours per month', initial: 80, min: 0, max: 400 } },
  curriculum: { label: 'Introduce reusable curriculum', value: { label: 'Delivery hours saved %', initial: 50, min: 1, max: 75 } },
} as const
export type LeverKind = keyof typeof leverDefinitions
export type Intervention = {
  id: string; month: number; target: World | 'both'
} & ({ kind: 'successor' | 'campus'; campusId: string } |
  { kind: Exclude<LeverKind, 'successor' | 'campus'>; value: number })

export type SimulationCampus = {
  id: string; name: string; active: boolean; hasSuccessor: boolean; readiness: number | null; knowledge: number
}
export function campusInputs(campuses: readonly Campus[]): SimulationCampus[] {
  return campuses.map(({ id, name, status, successor, knowledge, readiness }) => {
    const values = Object.values(readiness).filter(Number.isFinite)
    return {
      id, name, active: status === 'documented-active' || status === 'illustrative-new', hasSuccessor: Boolean(successor),
      readiness: values.length ? values.reduce((sum, value) => sum + clamp(value > 1 ? value / 100 : value), 0) / values.length : null,
      knowledge: knowledge.length,
    }
  })
}

type CampusState = {
  id: string; name: string; open: boolean; leadership: 'pipeline' | 'team-supported' | 'local' | 'vacant'
  documented: number; readiness: number; successor: boolean; graduation: number; openedAt: number
  workshops: number; lastWorkshop: number; reused: number; queued: boolean
}
type Totals = { workshops: number; attendees: number; projects: number; continued: number; mentorsTrained: number; reused: number }
export type Snapshot = {
  month: number; totals: Totals; flow: Totals; campuses: CampusState[]; mentors: number; mentorSlots: number;
  cash: number; creditPool: number; cashSpent: number; cashPerContinuing: number | null; volunteers: number;
  sponsorLoss: number; teamRemaining: number; departed: readonly string[]; changes: string[];
  constraints: { cash: boolean; credits: boolean; mentors: boolean; volunteers: boolean }
}
export type Verdict = { headline: string; independent: string[]; dependencies: string[]; interventions: string[] }
type Cohort = { campusId: string; builders: string[] }

const emptyTotals = (): Totals => ({ workshops: 0, attendees: 0, projects: 0, continued: 0, mentorsTrained: 0, reused: 0 })
const bound = (value: number | undefined, fallback: number, min: number, max: number) =>
  value === undefined || !Number.isFinite(value) ? fallback : Math.max(min, Math.min(max, Math.round(value)))
const clamp = (value: number) => Math.max(0, Math.min(1, value))
const money = (value: number) => Math.round(value * 100) / 100
const hit = (seed: number, key: string, chance: number) => {
  let hash = (2166136261 ^ seed) >>> 0
  for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619)
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b)
  hash = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b)
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296 < clamp(chance)
}

export function simulateWorld(
  inputs: readonly SimulationCampus[], assumptions: Assumptions, world: World, interventions: readonly Intervention[] = [],
): Snapshot[] {
  const config = { ...assumptions[world] }
  const campuses: CampusState[] = [...inputs].sort((a, b) => a.id.localeCompare(b.id)).map((campus, index) => ({
    id: campus.id, name: campus.name, open: campus.active, leadership: campus.active ? 'team-supported' : 'pipeline',
    documented: Math.min(1, campus.knowledge / assumptions.notesForKit), readiness: campus.readiness ?? config.readiness / 100,
    successor: campus.hasSuccessor, graduation: 7 + (index % assumptions.leadTenure) * 12, openedAt: campus.active ? 0 : -1,
    workshops: 0, lastWorkshop: -1, reused: 0, queued: false,
  }))
  const timeline = interventions.filter(({ target }) => target === 'both' || target === world)
  const snapshots: Snapshot[] = []
  const totals = emptyTotals()
  let cash = 0, creditPool = 0, cashSpent = 0, sponsorLoss = 0, kit = 0
  let volunteers = assumptions.volunteers, mentors = assumptions.startingMentors
  let teamRemaining = teamDepartures.reduce((count, { people }) => count + people.length, 0)
  let pending: Cohort[] = []

  for (let month = 0; month <= MAX_MONTH; month++) {
    const flow = emptyTotals()
    const changes: string[] = []
    const constraints = { cash: false, credits: false, mentors: false, volunteers: false }
    const departed = teamDepartures.find((event) => event.month === month)?.people ?? []
    for (const lever of timeline.filter((item) => item.month === month)) {
      if ('campusId' in lever) {
        const campus = campuses.find(({ id }) => id === lever.campusId)
        if (!campus) continue
        if (lever.kind === 'successor') {
          campus.successor = true
          if (campus.open && campus.leadership === 'vacant') {
            campus.leadership = 'local'
            campus.successor = false
            campus.graduation = nextGraduation(month, assumptions.leadTenure)
            changes.push(`${campus.name} has a local lead again.`)
          }
        } else if (!campus.open) campus.queued = true
      } else {
        const field = leverDefinitions[lever.kind].value
        const value = bound(lever.value, field.initial, field.min, field.max)
        switch (lever.kind) {
          case 'followUp': config.followUp = Math.max(value, config.followUp); break
          case 'mentor': mentors += value; break
          case 'sponsor': sponsorLoss = Math.min(assumptions.sponsorship, sponsorLoss + value); break
          case 'volunteer': volunteers = value; break
          case 'curriculum': kit = Math.max(value / 100, kit); break
        }
      }
    }
    teamRemaining -= departed.length
    if (departed.length) changes.push(`${departed.join(', ')} ${departed.length === 1 ? 'graduates' : 'graduate'}. Founding team hours leave the rota.`)
    const { term } = academicDate(month)
    let hours = volunteers + teamRemaining * assumptions.teamHours
    if (month > 0) {
      const net = (assumptions.grants + assumptions.sponsorship + assumptions.donations - sponsorLoss - assumptions.overhead) / 12
      cash += net
      creditPool += assumptions.credits / 12
      cashSpent += assumptions.overhead / 12
      for (const campus of campuses) {
        if (!campus.open || campus.leadership === 'vacant' || (month !== campus.graduation && !(teamRemaining === 0 && campus.leadership === 'team-supported'))) continue
        const chance = (campus.readiness + campus.documented) / 2
        const handedOver = campus.successor || hit(assumptions.seed, `handover:${campus.id}:${month}`, chance)
        campus.leadership = handedOver ? 'local' : 'vacant'
        campus.successor = false
        campus.graduation = nextGraduation(month, assumptions.leadTenure)
        campus.documented *= config.retention / 100
        changes.push(`${campus.name}: ${handedOver ? 'local lead takes over' : 'no successor; workshops pause'}.`)
      }
    }

    let slots = mentors * assumptions.mentorCapacity
    const mentorSlots = slots
    for (const cohort of pending) {
      const campus = campuses.find(({ id }) => id === cohort.campusId)!
      for (const builder of cohort.builders) {
        const supported = slots > 0
        if (supported) slots--
        else constraints.mentors = true
        const reachable = campus.leadership === 'vacant' ? assumptions.vacantFollowUp / 100 : 1
        const followUp = config.followUp / 100 * (supported ? 1 : assumptions.unsupportedFollowUp / 100) * reachable
        if (!hit(assumptions.seed, `${builder}:continue`, followUp)) continue
        flow.continued++
        if (hit(assumptions.seed, `${builder}:mentor`, config.mentorConversion / 100)) flow.mentorsTrained++
      }
    }
    mentors += flow.mentorsTrained
    pending = []

    if (month > 0) {
      // Rotate the dispatch order so a tight budget does not always stop the same campus.
      const offset = month % (campuses.length || 1)
      const order = [...campuses.slice(offset), ...campuses.slice(0, offset)]
      for (const campus of order) {
        if (!campus.open || campus.leadership === 'vacant') continue
        const builders: string[] = []
        for (let workshop = 0; workshop < assumptions.workshops; workshop++) {
          const key = `${campus.id}:${month}:${workshop}`
          if (term === 'Summer' && !hit(assumptions.seed, `${key}:summer`, assumptions.summer / 100)) continue
          if (campus.workshops && !hit(assumptions.seed, `${key}:repeat`, config.repeat / 100)) continue
          const saved = Math.max(campus.documented * config.reuse / 100, kit)
          const required = Math.max(1, Math.ceil(assumptions.deliveryHours * (1 - saved)))
          if (hours < required) { constraints.volunteers = true; continue }
          if (cash + 1e-6 < assumptions.workshopCash) { constraints.cash = true; continue }
          hours -= required
          cash -= assumptions.workshopCash
          cashSpent += assumptions.workshopCash
          flow.workshops++
          if (required < assumptions.deliveryHours) { campus.reused++; flow.reused++ }
          campus.workshops++
          campus.lastWorkshop = month
          campus.documented += (1 - campus.documented) * config.documentation / 100
          campus.readiness += (1 - campus.readiness) * campus.documented * assumptions.practice / 100
          for (let seat = 0; seat < assumptions.seats; seat++) {
            const person = `${key}:${seat}`
            if (!hit(assumptions.seed, `${person}:attend`, assumptions.attendance / 100)) continue
            flow.attendees++
            if (!hit(assumptions.seed, `${person}:build`, assumptions.firstProject / 100)) continue
            if (creditPool + 1e-6 < assumptions.creditCost) { constraints.credits = true; continue }
            creditPool -= assumptions.creditCost
            flow.projects++
            builders.push(person)
          }
        }
        pending.push({ campusId: campus.id, builders })
      }
    }

    for (const campus of campuses) {
      const eligible = campus.queued || (month > 0 && assumptions.workshops > 0 && totals.workshops + flow.workshops > 0
        && hit(assumptions.seed, `open:${campus.id}:${month}`, assumptions.openingRate / 100 * campus.readiness))
      if (campus.open || !eligible) continue
      if (hours < assumptions.openingHours) { constraints.volunteers = true; continue }
      hours -= assumptions.openingHours
      campus.open = true
      campus.queued = false
      campus.leadership = teamRemaining ? 'team-supported' : 'local'
      campus.openedAt = month
      campus.graduation = nextGraduation(month, assumptions.leadTenure)
      changes.push(`${campus.name} opens in this scenario.`)
    }
    for (const key of Object.keys(flow) as (keyof Totals)[]) totals[key] += flow[key]
    snapshots.push({
      month, totals: { ...totals }, flow, campuses: campuses.map((campus) => ({ ...campus })),
      mentors, mentorSlots, cash: money(cash), creditPool: money(Math.max(0, creditPool)), cashSpent: money(cashSpent),
      cashPerContinuing: totals.continued ? money(cashSpent / totals.continued) : null,
      volunteers: volunteers + teamRemaining * assumptions.teamHours, sponsorLoss, teamRemaining, departed, changes, constraints,
    })
  }
  return snapshots
}

function nextGraduation(month: number, tenure: number) {
  return 7 + 12 * (Math.floor((month - 7) / 12) + tenure)
}

export function continuityVerdict(history: readonly Snapshot[], month: number): Verdict {
  const snapshot = history[month]
  const served = new Set(history.slice(teamDepartures[1].month, month + 1)
    .flatMap(({ campuses, month: serviceMonth }) => campuses.filter(({ lastWorkshop }) => lastWorkshop === serviceMonth).map(({ id }) => id)))
  const independent = snapshot.campuses.filter(({ leadership, id }) => leadership === 'local' && served.has(id)).map(({ name }) => name)
  if (snapshot.teamRemaining === 0 && history.slice(teamDepartures[1].month, month + 1).some(({ flow }) => flow.mentorsTrained > 0)) {
    independent.push('Builders became mentors after the team left.')
  }
  if (snapshot.teamRemaining === 0 && history.slice(teamDepartures[1].month, month + 1).some(({ flow }) => flow.reused > 0)) {
    independent.push('Local teams reused the curriculum after handover.')
  }
  const dependencies = ['Workshops still draw on cash and local volunteer hours.', 'First projects draw on the separate credit pool.', 'Follow-up still needs mentor time.']
  const recent = history.slice(Math.max(0, month - 2), month + 1)
  const constrained = (key: keyof Snapshot['constraints']) => recent.some(({ constraints }) => constraints[key])
  const interventions: string[] = []
  if (snapshot.campuses.some(({ leadership, successor }) => leadership === 'vacant' || (leadership === 'team-supported' && !successor))) interventions.push('Assign a successor before the next handover.')
  if (constrained('volunteers') || snapshot.volunteers === 0) interventions.push('Raise volunteer capacity or reuse more curriculum.')
  if (constrained('cash') || snapshot.cash < 0) interventions.push('Test replacing lost cash in Assumptions before opening another campus.')
  if (constrained('credits')) interventions.push('Test restoring the in-kind credit pool in Assumptions.')
  if (constrained('mentors') || snapshot.mentors === 0) interventions.push('Add a mentor before asking more students to continue.')
  if (!interventions.length) interventions.push('Test a sponsor loss before committing to more workshops.')
  const headline = snapshot.teamRemaining ? 'Handover pending' : independent.length ? 'Some service carried on' : 'No independent service yet'
  return { headline, independent, dependencies, interventions }
}
