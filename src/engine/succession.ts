import type { TransferItem } from './readiness'

export type Succession = {
  lead: string
  candidates: string[]
  graduateDay: number
  successor: string | null
  received: string[]
  items: TransferItem[]
}

export function handoffPhase(handoff: Succession, day: number) {
  if (handoff.successor && handoff.items.length && handoff.items.every(({ id }) => handoff.received.includes(id))) return 'continued'
  if (day < handoff.graduateDay) return 'in-office'
  if (!handoff.successor) return 'vacant'
  return 'transfer'
}

export function assignSuccessor(handoff: Succession, day: number, successor: string): Succession {
  return handoffPhase(handoff, day) === 'vacant' && handoff.candidates.includes(successor)
    ? { ...handoff, successor }
    : handoff
}

export function transferNext(handoff: Succession, day: number): Succession {
  if (handoffPhase(handoff, day) !== 'transfer') return handoff
  const item = handoff.items.find(({ id }) => !handoff.received.includes(id))
  return item ? { ...handoff, received: [...handoff.received, item.id] } : handoff
}
