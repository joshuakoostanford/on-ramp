export type TransferItem = { id: string; title: string; text: string; category: 'Knowledge' | 'Responsibility' | 'Relationship' }

export function campusReadiness(expected: TransferItem[], received: string[], leadInOffice: boolean) {
  const has = new Set(received)
  const components = [
    { title: 'Leadership', weight: 25, value: leadInOffice ? 25 : 0,
      detail: leadInOffice ? 'A lead can run the next session.' : 'No lead is currently in office.' },
    ...(['Knowledge', 'Responsibility', 'Relationship'] as const).map((title) => {
      const items = expected.filter((item) => item.category === title)
      const count = items.filter((item) => has.has(item.id)).length
      return { title, weight: 25, value: items.length ? Math.round(25 * count / items.length) : 0,
        detail: items.length ? items.every((item) => has.has(item.id)) ? 'All items have an owner.' : 'Documented items still need an owner.' : 'Nothing has been recorded.' }
    }),
  ]
  return { score: components.reduce((total, part) => total + part.value, 0), components }
}
