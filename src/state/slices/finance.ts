import { seed } from '../../data/seed'
import { financeDefaults, financeEffects, modelFinance, normalizeInput } from '../../engine/finance'
import type { FinanceEffects, FinanceInput, FinanceInputs, ShockId } from '../../engine/finance'
import type { AppEvent, AppState } from '../store'

export type FinanceSlice = { finance: typeof seed.finance & { assumptions?: Partial<FinanceInputs> } }

export const createFinanceSlice = (): FinanceSlice => ({
  finance: structuredClone(seed.finance),
})

export const inputsFor = (finance: FinanceSlice['finance']): FinanceInputs => ({
  ...financeDefaults,
  grants: finance.inputs.revenue.grants, corporate: finance.inputs.revenue.corporate,
  individual: finance.inputs.revenue.individual, credits: finance.inputs.revenue.inKindCredits,
  workshops: finance.inputs.workshops, attendance: finance.inputs.slotsPerWorkshop,
  ...finance.assumptions,
})

type FinanceActions = Pick<AppState, 'finance' | 'commit' | 'student'>

function scenarioPayload({ student }: Pick<FinanceActions, 'student'>, previous: FinanceSlice['finance'], updated: FinanceSlice['finance']) {
  const before = financeEffects(modelFinance(inputsFor(previous), previous.shocks))
  const effects = financeEffects(modelFinance(inputsFor(updated), updated.shocks))
  const delta = <K extends keyof FinanceEffects>(key: K) => effects[key] - before[key]
  return {
    effects, before, scenario: { ...updated.shocks }, provenance: 'illustrative',
    network: { campusCount: effects.campuses, campusDelta: delta('campuses'), workshopDelta: delta('workshops') },
    resources: {
      creditSupport: effects.creditSupport, creditSupportDelta: delta('creditSupport'),
      creditGap: effects.creditGap, volunteerHoursDelta: delta('volunteerHours'),
      unavailableToolIds: updated.shocks.credits ? ['lovable'] : [],
    },
    pathways: {
      waitlisted: effects.unserved, waitlistDelta: delta('unserved'), continuingBuilderDelta: delta('continuationCapacity'),
      creditAffectedStudentIds: updated.shocks.credits && student.tools.includes('lovable') ? [student.profile.id] : [],
    },
  }
}

export function setFinanceInput({ finance, commit, student }: FinanceActions, key: FinanceInput, value: number) {
  const next = normalizeInput(key, value)
  if (inputsFor(finance)[key] === next) return
  const updated = { ...finance, assumptions: { ...finance.assumptions, [key]: next } }
  commit('finance.input.changed', 'finance', { key, value: next, ...scenarioPayload({ student }, finance, updated) }, () => ({ finance: updated }))
}

export function setFinanceShock({ finance, commit, student }: FinanceActions, id: ShockId, status: 0 | 1 | 2) {
  const previous = finance.shocks[id] ?? 0
  if (status === previous || (status === 2 && previous !== 1)) return
  const updated = { ...finance, shocks: { ...finance.shocks, [id]: status } }
  const action = status === 2 ? 'mitigated' : status === 1 ? 'applied' : 'cleared'
  commit(`finance.shock.${action}`, 'finance', { id, status, ...scenarioPayload({ student }, finance, updated) }, () => ({ finance: updated }))
}

export function latestFinanceShock(events: readonly AppEvent[]) {
  for (let i = events.length - 1; i >= 0; i--) {
    const event = events[i]
    if (event.source === 'finance' && event.type.startsWith('finance.shock.') && event.type !== 'finance.shock.inspected') return event
  }
}

export function latestFinanceEffects(events: readonly AppEvent[]): FinanceEffects | undefined {
  for (let i = events.length - 1; i >= 0; i--) {
    const { source, payload } = events[i]
    if (source === 'finance' && payload && typeof payload === 'object' && 'effects' in payload) {
      return payload.effects as FinanceEffects
    }
  }
}
