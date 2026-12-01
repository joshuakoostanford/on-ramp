import type { effectiveCustody } from '../../engine/succession'

type Items = ReturnType<typeof effectiveCustody>['items']

export function TransferPunch({ items }: { items: Items }) {
  if (!items.length || items.some(item => !item.accepted)) return null
  const day = items.every(i => i.acceptedDay !== null) ? Math.max(...items.map(i => i.acceptedDay!)) : null
  const label = `Accepted${day === null ? '' : ` · Day ${day}`}`
  return <svg viewBox="0 0 220 68" width="220" height="68" className="transfer-punch" role="img" aria-label={label}>
    <path fill="#ddeb86" fillRule="evenodd" d="M0 0h220v68H0V40a6 6 0 0 0 0-12z M24 34a9 9 0 1 0 18 0 9 9 0 1 0-18 0z" />
    <g fill="#192d3b" fontFamily="monospace">
      <path d="M61 4v60" stroke="currentColor" strokeDasharray="2 4" />
      <path d="M15 34h5m26 0h5M33 16v5m0 26v5" stroke="#192d3b" />
      <text x="74" y="22" fontSize="10" letterSpacing="1.1">LEAD TRANSFER</text>
      <text x="72" y="44" fontSize="24" fontWeight="700">ACCEPTED</text>
      {day !== null && <text x="74" y="59" fontSize="10" letterSpacing="1">SIM DAY {day}</text>}
    </g>
  </svg>
}
