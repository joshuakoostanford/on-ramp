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
  { key: 'mentorDeparture', label: 'Active mentors leaving each month', initial: 5, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'mentorCapacity', label: 'Students supported per mentor per month', initial: 5, min: 0, max: 100, step: 1 },
  { key: 'unsupportedFollowUp', label: 'Follow-up rate without a mentor slot', initial: 35, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'vacantFollowUp', label: 'Follow-up reach at a campus with no lead', initial: 50, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'notesForKit', label: 'Shared notes needed for full documentation', initial: 5, min: 1, max: 50, step: 1 },
  { key: 'practice', label: 'Readiness gap closed by a documented workshop', initial: 25, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'leadTenure', label: 'Campus convener tenure (academic years)', initial: 2, min: 1, max: 4, step: 1 },
  { key: 'openingRate', label: 'Monthly opening chance if capacity allows', initial: 8, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'localHost', label: 'Proposed campuses with an illustrative local host', initial: 0, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'grants', label: 'Annual grant cash', initial: financialBaseline.revenue.grants, min: 0, max: 50000, step: 1, unit: '$' },
  { key: 'sponsorship', label: 'Annual corporate sponsorship cash', initial: financialBaseline.revenue.corporate, min: 0, max: 50000, step: 1, unit: '$' },
  { key: 'donations', label: 'Annual individual donations', initial: financialBaseline.revenue.individual, min: 0, max: 50000, step: 1, unit: '$' },
  { key: 'overhead', label: 'Annual cash overhead', initial: financialBaseline.expenses.followUpTools + financialBaseline.expenses.managementAndGeneral + financialBaseline.expenses.fundraising, min: 0, max: 50000, step: 1, unit: '$' },
  { key: 'workshopCash', label: 'Cash per workshop', initial: financialBaseline.suppliesPerWorkshop + financialBaseline.travelPerWorkshop, min: 0, max: 5000, step: 1, unit: '$' },
  { key: 'credits', label: 'Annual in-kind credit pool', initial: financialBaseline.revenue.inKindCredits, min: 0, max: 50000, step: 1, unit: '$' },
  { key: 'creditCost', label: 'In-kind credits per first project', initial: 20, min: 0, max: 500, step: 1, unit: '$' },
  { key: 'cashRenewal', label: 'Cash revenue renewed each year', initial: 100, min: 0, max: 100, step: 1, unit: '%' },
  { key: 'creditRenewal', label: 'In-kind credit allocation renewed each year', initial: 100, min: 0, max: 100, step: 1, unit: '%' },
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
  leader?: string | null; initialLocal?: boolean; acceptedHandover?: boolean; joinedMentors?: number; firstBuilders?: number
}
export type CampusSignals = Record<string, { acceptedLead?: string; joinedMentors?: number; firstBuilders?: number }>
export function campusInputs(campuses: readonly Campus[], signals: CampusSignals = {}): SimulationCampus[] {
  return campuses.map(({ id, name, status, leader, successor, knowledge, readiness }) => {
    const values = Object.values(readiness).filter(Number.isFinite)
    const { acceptedLead, joinedMentors, firstBuilders } = signals[id] ?? {}
    return {
      id, name, active: status === 'documented-active' || status === 'illustrative-new', hasSuccessor: Boolean(successor && !acceptedLead),
      // Campus Studio writes weighted percentage-point contributions, which add up to its readiness score.
      readiness: values.length ? clamp(values.reduce((sum, value) => sum + Math.max(0, value), 0) / 100) : null,
      leader: acceptedLead ?? leader, initialLocal: Boolean(acceptedLead || (status === 'illustrative-new' && leader)),
      acceptedHandover: Boolean(acceptedLead),
      knowledge: knowledge.length, joinedMentors, firstBuilders,
    }
  })
}

export type Block = 'vacant' | 'volunteers' | 'cash' | 'credits' | 'mentors' | 'followUp'
export const blockLabels: Record<Block, string> = {
  vacant: 'No local lead', volunteers: 'Volunteer hours', cash: 'Workshop cash',
  credits: 'In-kind credits', mentors: 'Mentor slots', followUp: 'Follow-up lost',
}
const transitionOrder: Block[] = ['vacant', 'volunteers', 'cash', 'credits', 'mentors', 'followUp']
export type CampusState = {
  id: string; name: string; open: boolean; leadership: 'pipeline' | 'team-supported' | 'local' | 'vacant'
  documented: number; readiness: number; successor: boolean; graduation: number; openedAt: number
  workshops: number; lastWorkshop: number; reused: number; queued: boolean
  lastLocalWorkshop: number | null; lastHandover: number | null; limit: Block | null;
  host: string | null; staffing: string;
}
type Totals = { workshops: number; attendees: number; projects: number; continued: number; mentorsTrained: number; reused: number }
export type SponsorEffect = { id: string; requested: number; effective: number; remaining: number }
export type TrackChange = { campusId: string; result: 'handover' | 'vacancy' | 'opening' }
export type Snapshot = {
  month: number; totals: Totals; flow: Totals; campuses: CampusState[]; mentors: number; mentorSlots: number;
  cash: number; creditPool: number; cashSpent: number; cashPerContinuing: number | null; volunteers: number;
  sponsorLoss: number; teamRemaining: number; departed: readonly string[]; changes: string[];
  teamHoursWithdrawn: number; trackChanges: TrackChange[]; sponsorEffects: SponsorEffect[];
  cashReceipts: number; overheadRequired: number; overheadPaid: number; overheadUnpaid: number; workshopPaid: number;
  returningBuilders: number; continuationLosses: number; mentorsDeparted: number;
  firstBlock: Block | null; constraints: Record<Block, boolean>;
}
export const RECENT_SERVICE_MONTHS = 3
export type Verdict = { headline: string; independent: string[]; dependencies: string[]; interventions: string[];
  campusService: (CampusState & { recent: boolean })[]; mentorsAfterDeparture: number; reuseAfterDeparture: number }
type Cohort = { campusId: string; builders: string[] }

const emptyTotals = (): Totals => ({ workshops: 0, attendees: 0, projects: 0, continued: 0, mentorsTrained: 0, reused: 0 })
const bound = (value: number | undefined, fallback: number, min: number, max: number) =>
  value === undefined || !Number.isFinite(value) ? fallback : Math.max(min, Math.min(max, Math.round(value)))
const clamp = (value: number) => Math.max(0, Math.min(1, value))
const money = (value: number) => Math.round(value * 100) / 100
const installment = (annual: number, month: number) =>
  (Math.round(annual * 100 * month / 12) - Math.round(annual * 100 * (month - 1) / 12)) / 100
const stableGraduation = (id: string, tenure: number) => {
  const year = id === 'foothill' ? 0 : id === 'menlo' ? 1 :
    Array.from(id).reduce((hash, char) => Math.imul(hash, 31) + char.charCodeAt(0), id.length) >>> 0
  return 7 + year % tenure * 12
}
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
  const campuses: CampusState[] = [...inputs].sort((a, b) => a.id.localeCompare(b.id)).map((campus) => ({
    id: campus.id, name: campus.name, open: campus.active,
    leadership: !campus.active ? 'pipeline' : campus.initialLocal ? 'local' : 'team-supported',
    documented: Math.min(1, campus.knowledge / assumptions.notesForKit), readiness: campus.readiness ?? config.readiness / 100,
    successor: campus.hasSuccessor, graduation: stableGraduation(campus.id, assumptions.leadTenure), openedAt: campus.active ? 0 : -1,
    workshops: 0, lastWorkshop: -1, reused: 0, queued: false,
    lastLocalWorkshop: null, lastHandover: campus.acceptedHandover && campus.active ? 0 : null, limit: null,
    host: campus.leader ?? null,
    staffing: campus.initialLocal ? 'Shared local lead' : campus.active ? 'Illustrative founding team support' : 'No host assigned',
  }))
  const timeline = interventions.filter(({ target }) => target === 'both' || target === world)
  const snapshots: Snapshot[] = []
  const totals = emptyTotals()
  let creditPool = 0, sponsorLoss = 0, kit = 0
  let cashReceipts = 0, overheadRequired = 0, overheadPaid = 0, workshopPaid = 0
  let volunteers = assumptions.volunteers, mentors = assumptions.startingMentors + inputs.reduce((n, campus) => n + (campus.joinedMentors ?? 0), 0)
  let mentorExitCarry = 0
  let teamRemaining = teamDepartures.reduce((count, { people }) => count + people.length, 0)
  let pending: Cohort[] = []

  for (let month = 0; month <= MAX_MONTH; month++) {
    const flow = emptyTotals()
    const changes: string[] = []
    const trackChanges: TrackChange[] = []
    const sponsorEffects: SponsorEffect[] = []
    const constraints = { cash: false, credits: false, mentors: false, volunteers: false, vacant: false, followUp: false }
    const year = Math.floor(Math.max(0, month - 1) / 12)
    const renewal = (assumptions.cashRenewal / 100) ** year
    const annualSponsor = Math.max(0, Math.round(assumptions.sponsorship * renewal) - sponsorLoss)
    const departed = teamDepartures.find((event) => event.month === month)?.people ?? []
    const mark = (campus: CampusState, key: Block) => {
      constraints[key] = true
      if (!campus.limit || transitionOrder.indexOf(key) < transitionOrder.indexOf(campus.limit)) campus.limit = key
    }
    for (const campus of campuses) campus.limit = null
    mentorExitCarry += month > 0 ? mentors * assumptions.mentorDeparture / 100 : 0
    const mentorsDeparted = Math.min(mentors, Math.floor(mentorExitCarry + 1e-8))
    mentorExitCarry = Math.max(0, mentorExitCarry - mentorsDeparted)
    mentors -= mentorsDeparted
    const lossBefore = sponsorLoss
    for (const lever of timeline.filter((item) => item.month === month)) {
      if ('campusId' in lever) {
        const campus = campuses.find(({ id }) => id === lever.campusId)
        if (!campus) continue
        if (lever.kind === 'successor') {
          campus.successor = true
          if (campus.open && campus.leadership === 'vacant') {
            campus.leadership = 'local'
            campus.successor = false
            campus.host = null
            campus.staffing = 'Assigned local successor'
            campus.lastHandover = month
            campus.graduation = nextGraduation(month, assumptions.leadTenure)
            trackChanges.push({ campusId: campus.id, result: 'handover' })
            changes.push(`${campus.name} has a local lead again.`)
          }
        } else if (!campus.open) campus.queued = true
      } else {
        const field = leverDefinitions[lever.kind].value
        const value = bound(lever.value, field.initial, field.min, field.max)
        switch (lever.kind) {
          case 'followUp': config.followUp = Math.max(value, config.followUp); break
          case 'mentor': mentors += value; break
          case 'sponsor': {
            const remaining = annualSponsor - (sponsorLoss - lossBefore)
            const effective = Math.min(remaining, value)
            sponsorLoss += effective
            sponsorEffects.push({ id: lever.id, requested: value, effective, remaining: remaining - effective })
            break
          }
          case 'volunteer': volunteers = value; break
          case 'curriculum': kit = Math.max(value / 100, kit); break
        }
      }
    }
    teamRemaining -= departed.length
    if (departed.length) changes.push(`${departed.join(', ')} ${departed.length === 1 ? 'graduates' : 'graduate'}. Founding team hours leave the rota.`)
    const { term } = academicDate(month)
    let localHours = volunteers
    let hours = volunteers + teamRemaining * assumptions.teamHours
    if (month > 0) {
      const revenue = (assumptions.grants + assumptions.donations) * renewal + Math.max(0, Math.round(assumptions.sponsorship * renewal) - sponsorLoss)
      cashReceipts = money(cashReceipts + installment(revenue, month - year * 12))
      creditPool = money(creditPool + installment(assumptions.credits * (assumptions.creditRenewal / 100) ** year, month - year * 12))
      overheadRequired = money(overheadRequired + installment(assumptions.overhead, month - year * 12))
      overheadPaid = money(Math.min(overheadRequired, cashReceipts - workshopPaid))
      for (const campus of campuses) {
        if (!campus.open || campus.leadership === 'vacant' || (month !== campus.graduation && !(teamRemaining === 0 && campus.leadership === 'team-supported'))) continue
        const chance = (campus.readiness + campus.documented) / 2
        const handedOver = campus.successor || hit(assumptions.seed, `handover:${campus.id}:${month}`, chance)
        campus.leadership = handedOver ? 'local' : 'vacant'
        campus.host = null
        campus.staffing = handedOver ? (campus.successor ? 'Assigned local successor' : 'Illustrative local handover') : 'No local lead'
        if (handedOver) campus.lastHandover = month
        trackChanges.push({ campusId: campus.id, result: handedOver ? 'handover' : 'vacancy' })
        campus.successor = false
        campus.graduation = nextGraduation(month, assumptions.leadTenure)
        campus.documented *= config.retention / 100
        changes.push(`${campus.name}: ${handedOver ? 'local lead takes over' : 'no successor; workshops pause'}.`)
      }
    }

    if (month === 1) for (const input of inputs) if (input.active && input.firstBuilders) {
      pending.push({ campusId: input.id, builders: Array.from({ length: input.firstBuilders }, (_, i) => `shared:${input.id}:${i}`) })
    }
    let returningBuilders = 0
    let slots = mentors * assumptions.mentorCapacity
    const mentorSlots = slots
    for (const cohort of pending) {
      const campus = campuses.find(({ id }) => id === cohort.campusId)!
      for (const builder of cohort.builders) {
        returningBuilders++
        const supported = slots > 0
        if (supported) slots--
        const reachable = campus.leadership === 'vacant' ? assumptions.vacantFollowUp / 100 : 1
        const fullFollowUp = config.followUp / 100 * reachable
        const followUp = fullFollowUp * (supported ? 1 : assumptions.unsupportedFollowUp / 100)
        if (!hit(assumptions.seed, `${builder}:continue`, followUp)) {
          const lostToMentor = !supported && hit(assumptions.seed, `${builder}:continue`, fullFollowUp)
          const lostToVacancy = reachable < 1 && hit(assumptions.seed, `${builder}:continue`, config.followUp / 100)
          mark(campus, lostToMentor ? 'mentors' : lostToVacancy ? 'vacant' : 'followUp')
          continue
        }
        flow.continued++
        if (hit(assumptions.seed, `${builder}:mentor`, config.mentorConversion / 100)) flow.mentorsTrained++
      }
    }
    mentors += flow.mentorsTrained
    pending = []

    if (month > 0) {
      const open = campuses.filter((campus) => campus.open)
      const offset = month % (open.length || 1)
      const order = [...open.slice(offset), ...open.slice(0, offset)]
      for (const campus of order) {
        if (campus.leadership === 'vacant') { mark(campus, 'vacant'); continue }
        const builders: string[] = []
        for (let workshop = 0; workshop < assumptions.workshops; workshop++) {
          const key = `${campus.id}:${month}:${workshop}`
          if (term === 'Summer' && !hit(assumptions.seed, `${key}:summer`, assumptions.summer / 100)) continue
          if (campus.workshops && !hit(assumptions.seed, `${key}:repeat`, config.repeat / 100)) continue
          const saved = Math.max(campus.documented * config.reuse / 100, kit)
          const required = Math.max(1, Math.ceil(assumptions.deliveryHours * (1 - saved)))
          if (hours < required) { mark(campus, 'volunteers'); continue }
          if (cashReceipts - overheadPaid - workshopPaid + 1e-6 < assumptions.workshopCash) { mark(campus, 'cash'); continue }
          if (campus.leadership === 'local' && localHours >= required) campus.lastLocalWorkshop = month
          localHours = Math.max(0, localHours - required)
          hours -= required
          workshopPaid += assumptions.workshopCash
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
            if (creditPool + 1e-6 < assumptions.creditCost) { mark(campus, 'credits'); continue }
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
      campus.queued = true
      const hasLocalHost = campus.successor || Boolean(campus.host)
        || hit(assumptions.seed, `host:${campus.id}`, assumptions.localHost / 100)
      if (!hasLocalHost && !teamRemaining) { mark(campus, 'vacant'); continue }
      if (hours < assumptions.openingHours) { mark(campus, 'volunteers'); continue }
      hours -= assumptions.openingHours
      campus.open = true
      campus.queued = false
      campus.leadership = hasLocalHost ? 'local' : 'team-supported'
      campus.staffing = campus.host ? 'Shared local host' : campus.successor ? 'Assigned local host' : hasLocalHost ? 'Illustrative local host' : 'Illustrative founding team support'
      campus.successor = false
      trackChanges.push({ campusId: campus.id, result: 'opening' })
      campus.openedAt = month
      campus.graduation = nextGraduation(month, assumptions.leadTenure)
      changes.push(`${campus.name} opens in this scenario.`)
    }
    const cashSpent = money(overheadPaid + workshopPaid)
    for (const key of Object.keys(flow) as (keyof Totals)[]) totals[key] += flow[key]
    snapshots.push({
      month, totals: { ...totals }, flow, campuses: campuses.map((campus) => ({ ...campus })),
      mentors, mentorSlots, cash: money(cashReceipts - cashSpent), creditPool: money(Math.max(0, creditPool)), cashSpent,
      cashReceipts, overheadRequired, overheadPaid, overheadUnpaid: money(overheadRequired - overheadPaid), workshopPaid,
      cashPerContinuing: totals.continued ? money(cashSpent / totals.continued) : null,
      volunteers: volunteers + teamRemaining * assumptions.teamHours, sponsorLoss, teamRemaining, departed, changes, constraints,
      teamHoursWithdrawn: departed.length * assumptions.teamHours, trackChanges, sponsorEffects,
      firstBlock: transitionOrder.find((key) => constraints[key]) ?? null, returningBuilders,
      continuationLosses: returningBuilders - flow.continued, mentorsDeparted,
    })
  }
  return snapshots
}

function nextGraduation(month: number, tenure: number) {
  return 7 + 12 * (Math.floor((month - 7) / 12) + tenure)
}

export function continuityVerdict(history: readonly Snapshot[], month: number): Verdict {
  const snapshot = history[month]
  const after = history.slice(teamDepartures[1].month, month + 1)
  const campusService = snapshot.campuses.filter(({ open, queued }) => open || queued).map((campus) => ({
    ...campus,
    recent: campus.leadership === 'local' && campus.lastLocalWorkshop !== null
      && campus.lastLocalWorkshop >= Math.max(teamDepartures[1].month, month - RECENT_SERVICE_MONTHS + 1)
      && !(['cash', 'volunteers'].includes(campus.limit ?? '') && campus.lastWorkshop !== month)
      && (snapshot.volunteers > 0 || campus.lastLocalWorkshop === month),
  }))
  const independent = campusService.filter(({ recent }) => recent).map(({ name }) => name)
  const mentorsAfterDeparture = after.reduce((count, { flow }) => count + flow.mentorsTrained, 0)
  const reuseAfterDeparture = after.reduce((count, { flow }) => count + flow.reused, 0)
  const dependencies = ['Workshops still draw on cash and local volunteer hours.', 'First projects draw on the separate credit pool.', 'Follow-up still needs mentor time.']
  const recent = history.slice(Math.max(0, month - 2), month + 1)
  const constrained = (key: keyof Snapshot['constraints']) => recent.some(({ constraints }) => constraints[key])
  const interventions: string[] = []
  if (snapshot.campuses.some(({ leadership, successor, limit }) => leadership === 'vacant' || limit === 'vacant' || (leadership === 'team-supported' && !successor))) interventions.push('Assign a local lead or successor.')
  if (constrained('volunteers') || snapshot.volunteers === 0) interventions.push('Raise volunteer capacity or reuse more curriculum.')
  if (constrained('cash') || snapshot.overheadUnpaid > 0) interventions.push('Test replacing lost cash in Assumptions before opening another campus.')
  if (constrained('credits')) interventions.push('Test restoring the in-kind credit pool in Assumptions.')
  if (constrained('mentors') || snapshot.mentors === 0) interventions.push('Add a mentor before asking more students to continue.')
  if (constrained('followUp')) interventions.push('Improve follow-up so more builders come back.')
  if (!interventions.length) interventions.push('Test a sponsor loss before committing to more workshops.')
  const headline = snapshot.teamRemaining ? 'Handover pending' : independent.length ? 'Local workshops continue'
    : snapshot.campuses.some(({ lastLocalWorkshop }) => lastLocalWorkshop !== null && lastLocalWorkshop >= teamDepartures[1].month)
      ? 'Local workshops are not continuing' : 'No independent service yet'
  return { headline, independent, dependencies, interventions, campusService, mentorsAfterDeparture, reuseAfterDeparture }
}
