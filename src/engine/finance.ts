import { financialBaseline as baseline } from '../data/financials'

export const financeDefaults = {
  grants: baseline.revenue.grants, corporate: baseline.revenue.corporate, individual: baseline.revenue.individual,
  credits: baseline.revenue.inKindCredits, workshops: baseline.workshops, attendance: baseline.slotsPerWorkshop,
  staffing: 0, mentorHours: 180, continuation: 30,
}
export type FinanceInputs = typeof financeDefaults
export type FinanceInput = keyof FinanceInputs
export const inputLimits: Record<FinanceInput, readonly [number, number, number]> = {
  grants: [0, 50000, 100], corporate: [0, 50000, 100], individual: [0, 50000, 100], credits: [0, 60000, 100],
  workshops: [0, 96, 1], attendance: [0, 80, 1], staffing: [0, 480, 8], mentorHours: [0, 800, 5], continuation: [0, 100, 1],
}
export const normalizeInput = (key: FinanceInput, value: number) =>
  Number.isFinite(value) ? Math.round(Math.max(inputLimits[key][0], Math.min(inputLimits[key][1], value))) : financeDefaults[key]

export const shockOptions = [
  { id: 'sponsor', label: 'Sponsor withdraws', recovery: 'Run fewer workshops', loss: 'Corporate cash drops out of the projection.', tradeoff: 'Reduce the booking plan by one quarter. There are fewer seats and less travel to pay for.' },
  { id: 'leader', label: 'Campus lead graduates', recovery: 'Use a shared handover', loss: 'Until a new lead is prepared, the campus line loses booking capacity.', tradeoff: 'Restore most bookings through a shared lead. Pay for a staff handover.' },
  { id: 'credits', label: 'AI credits disappear', recovery: 'Use paper and free tools', loss: 'Credit-backed builds lose their tool allocation. Cash does not change.', tradeoff: 'Keep a no-credit build route, with fewer students expected to continue than with full credits.' },
  { id: 'volunteers', label: 'Volunteer hours drop', recovery: 'Pay for facilitation', loss: 'Fewer facilitators are available to run booked sessions.', tradeoff: 'Buy back some delivery hours. These come out of the cash budget.' },
  { id: 'demand', label: 'Student demand spikes', recovery: 'Open more seats', loss: 'More students ask for a place. The schedule does not change on its own.', tradeoff: 'Batch larger workshops. More seats need more supplies and credits, and mentoring stays capped.' },
  { id: 'expansion', label: 'Network expands', recovery: 'Phase the rollout', loss: 'New campuses add bookings, staffing and infrastructure needs.', tradeoff: 'Open one new campus first. The deferred campuses stay on the waitlist.' },
] as const
export type ShockId = typeof shockOptions[number]['id']
export type ShockState = Partial<Record<ShockId, number>>

export function modelFinance(inputs: FinanceInputs, shocks: ShockState = {}) {
  const active = (id: ShockId) => (shocks[id] ?? 0) > 0
  const recovered = (id: ShockId) => (shocks[id] ?? 0) === 2
  const newCampuses = active('expansion') ? (recovered('expansion') ? 1 : 3) : 0
  const campuses = 2 + newCampuses
  const requestedWorkshops = inputs.workshops + (active('expansion') ? 24 : 0)
  const planned = Math.floor((inputs.workshops + newCampuses * 8) * (recovered('sponsor') ? .75 : 1))
  const tier = planned > 48 || campuses >= 5 ? 2 : planned > 24 || campuses > 2 ? 1 : 0
  const infrastructure = [0, 900, 2400][tier]
  const tierHours = [0, 48, 120][tier]
  const paidHours = inputs.staffing + tierHours + (recovered('leader') ? 8 : 0) + (recovered('volunteers') ? 32 : 0)
  const staffingCost = paidHours * 30
  const volunteerHours = active('volunteers') ? 72 : 144
  const hostLimit = active('leader') ? Math.floor(planned * (recovered('leader') ? .9 : .5)) : planned
  const workshopCapacity = Math.floor((volunteerHours + paidHours) / 6)
  const workshops = Math.min(planned, hostLimit, workshopCapacity)
  const demand = Math.ceil(requestedWorkshops * inputs.attendance * (active('demand') ? 1.5 : 1))
  const seats = inputs.attendance + (recovered('demand') ? Math.ceil(inputs.attendance * .25) : 0)
  const attendees = Math.min(demand, workshops * seats)

  const cashLines = [inputs.grants, active('sponsor') ? 0 : inputs.corporate, inputs.individual]
  const cashSupport = cashLines.reduce((sum, line) => sum + line, 0)
  const inKindSupport = active('credits') ? 0 : inputs.credits
  const suppliesPerWorkshop = baseline.suppliesPerWorkshop + Math.max(0, seats - baseline.slotsPerWorkshop) * 4
  const travelPerWorkshop = baseline.travelPerWorkshop
  const perWorkshop = suppliesPerWorkshop + travelPerWorkshop
  const deliveryCost = workshops * perWorkshop
  const fixedCost = baseline.expenses.followUpTools + baseline.expenses.managementAndGeneral + baseline.expenses.fundraising
  const cashExpenses = fixedCost + deliveryCost + staffingCost + infrastructure
  const creditNeed = attendees * baseline.expenses.creditsDistributed / baseline.annualSlots
  const creditsUsed = Math.min(inKindSupport, creditNeed)
  const creditCoverage = creditNeed ? creditsUsed / creditNeed : 1
  const fallback = recovered('credits') ? .8 : .5
  const potentialBuilders = Math.floor(attendees * inputs.continuation / 100 * (fallback + (1 - fallback) * creditCoverage))
  const mentorCapacity = Math.floor(inputs.mentorHours)
  const builders = Math.min(potentialBuilders, mentorCapacity)
  const surplus = cashSupport - cashExpenses

  return {
    campuses, planned, tier, infrastructure, paidHours, staffingCost, volunteerHours, workshopCapacity, workshops, demand, seats,
    attendees, waitlisted: demand - attendees, mentorCapacity, potentialBuilders, builders,
    cashLines, cashSupport, inKindSupport, creditsUsed, creditNeed, creditGap: creditNeed - creditsUsed,
    cashExpenses, fixedCost, deliveryCost, suppliesPerWorkshop, travelPerWorkshop, perWorkshop, totalExpenses: cashExpenses + creditsUsed,
    cashCovered: surplus >= 0,
    totalSupport: cashSupport + inKindSupport, surplus, fundingGap: Math.max(0, -surplus),
    hhi: cashSupport ? cashLines.reduce((sum, line) => sum + (line / cashSupport) ** 2, 0) * 10000 : null,
    costPerAttendee: attendees ? cashExpenses / attendees : null,
    costPerBuilder: builders ? cashExpenses / builders : null,
    impactEfficiency: builders / cashExpenses * 1000,
  }
}

export type FinanceEffects = ReturnType<typeof financeEffects>
export function financeEffects(model: ReturnType<typeof modelFinance>) {
  return {
    campuses: model.campuses, workshops: model.workshops, unserved: model.waitlisted, continuationCapacity: model.builders,
    cashBalance: model.surplus, creditGap: model.creditGap, mentorHours: model.mentorCapacity,
    requested: model.demand, seatsFilled: model.attendees, creditSupport: model.inKindSupport,
    volunteerHours: model.volunteerHours, workshopCapacity: model.workshopCapacity, fundingGap: model.fundingGap,
  }
}
