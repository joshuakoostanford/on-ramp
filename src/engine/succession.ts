import { campusReadiness } from './readiness'
import type { TransferItem } from './readiness'

export type Succession = {
  lead: string
  candidates: string[]
  graduateDay: number
  successor: string | null
  received: string[]
  receivedOn?: Record<string, number>
  items: TransferItem[]
}

export function handoffPhase(handoff: Succession, day: number): 'in-office' | 'vacant' | 'transfer' | 'continued' {
  if (day < handoff.graduateDay) return 'in-office'
  if (handoff.successor && handoff.items.length && handoff.items.every(({ id }) => handoff.received.includes(id))) return 'continued'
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
  return item ? { ...handoff, received: [...handoff.received, item.id],
    receivedOn: { ...handoff.receivedOn, [item.id]: day } } : handoff
}

export function effectiveCustody(handoff: Succession, day: number) {
  const phase = handoffPhase(handoff, day)
  const synthetic = (name: string | null) => name ? { name, provenance: 'synthetic' as const } : null
  const lead = synthetic(phase === 'in-office' ? handoff.lead : phase === 'continued' ? handoff.successor : null)
  const incoming = phase !== 'in-office' ? synthetic(handoff.successor) : null
  const items = handoff.items.map((item) => {
    const accepted = Boolean(incoming && handoff.received.includes(item.id))
    return { ...item, owner: phase === 'in-office' ? lead : accepted ? incoming : null,
      accepted, acceptedDay: accepted ? handoff.receivedOn?.[item.id] ?? null : null }
  })
  const readiness = campusReadiness(handoff.items, items.filter(({ owner }) => owner).map(({ id }) => id), Boolean(lead))
  return { phase, lead, incoming, items, readiness }
}
