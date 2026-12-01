export type Provenance = 'documented' | 'projected' | 'synthetic' | 'illustrative'

export function Prov({ kind }: { kind: Provenance }) {
  return <span className={`prov prov--${kind} mono`} title={kind}>{kind}</span>
}
