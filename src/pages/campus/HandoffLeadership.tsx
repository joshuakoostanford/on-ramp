import type { effectiveCustody } from '../../engine/succession'
import { Prov } from '../../ui/Prov'

export function HandoffLeadership({ outgoing, phase, lead, incoming }: Pick<ReturnType<typeof effectiveCustody>, 'phase' | 'lead' | 'incoming'> & { outgoing: string }) {
  const graduated = phase === 'transfer' || phase === 'vacant'
  return <p>
    {graduated ? <><strong>Lead: {outgoing} (graduated)</strong> <Prov kind="synthetic" /></> :
      <><strong>Active lead: {lead?.name}</strong> {lead && <Prov kind={lead.provenance} />}</>}
    {' / '}
    {phase === 'continued' ? <>Previous lead: {outgoing} <Prov kind="synthetic" /></> :
      <>Successor: {incoming?.name ?? 'Not assigned'} {incoming && <Prov kind={incoming.provenance} />}</>}
  </p>
}
