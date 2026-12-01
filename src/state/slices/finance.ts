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

type FinanceActions = Pick<AppState, 'finance' | 'commit'>

export function setFinanceInput({ finance, commit }: FinanceActions, key: FinanceInput, value: number) {
  const next = normalizeInput(key, value)
  if (inputsFor(finance)[key] === next) return
  const updated = { ...finance, assumptions: { ...finance.assumptions, [key]: next } }
  commit('finance.input.changed', 'finance', { key, value: next, effects: financeEffects(modelFinance(inputsFor(updated), updated.shocks)) }, () => ({ finance: updated }))
}

export function setFinanceShock({ finance, commit }: FinanceActions, id: ShockId, status: 0 | 1 | 2) {
  const previous = finance.shocks[id] ?? 0
  if (status === previous || (status === 2 && previous !== 1)) return
  const updated = { ...finance, shocks: { ...finance.shocks, [id]: status } }
  const action = status === 2 ? 'mitigated' : status === 1 ? 'applied' : 'cleared'
  commit(`finance.shock.${action}`, 'finance', { id, status, effects: financeEffects(modelFinance(inputsFor(updated), updated.shocks)) }, () => ({ finance: updated }))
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
