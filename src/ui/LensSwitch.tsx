import type { CSSProperties } from 'react'

export function LensSwitch<T extends string | number>({ label, values, value, onChange, format = String }: {
  label: string; values: readonly T[]; value: T; onChange: (value: T) => void; format?: (value: T) => string
}) {
  return <div role="group" aria-label={label} className="lens-switch" style={{
    '--count': values.length, '--selected': values.indexOf(value),
  } as CSSProperties}>
    <i aria-hidden="true"/>
    {values.map(v => <button type="button" key={v} aria-pressed={value === v} onClick={()=>onChange(v)}>{format(v)}</button>)}
  </div>
}
