import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { Prov } from '../../ui/Prov'
import type { Provenance } from '../../ui/Prov'
import { Stop } from '../../ui/Stop'
import './observatory.css'

const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
const exactMoney = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
export const integer = (value: number) => whole.format(value)
export const dollars = (value: number) => money.format(value)
export const dollarRate = (value: number) => exactMoney.format(value)
export const percent = (value: number) => `${integer(value)}%`

export function FigureValue({ value, format = integer, kind }: { value: number | null; format?: (value: number) => string; kind: Provenance }) {
  const reduced = useReducedMotion()
  const cursor = useMotionValue(value ?? 0)
  const formatted = useTransform(cursor, format)
  useEffect(() => {
    if (value === null || reduced) {
      cursor.jump(value ?? 0)
      return
    }
    const animation = animate(cursor, value, { duration: .52, ease: [.2, .8, .2, 1] })
    return () => animation.stop()
  }, [cursor, reduced, value])
  return <span className="obs-figure-value">
    {value === null ? <span aria-label="Not available">—</span> : <><span className="sr-only">{format(value)}</span>
      <motion.span aria-hidden="true">{formatted}</motion.span></>}
    <Prov kind={kind} />
  </span>
}

export function Readout({ label, value, kind, format, note }: { label: string; value: number | null; kind: Provenance; format?: (value: number) => string; note?: string }) {
  return <div className="obs-readout"><dt>{label}</dt><dd><FigureValue value={value} format={format} kind={kind} /></dd>{note && <dd className="obs-readout-note">{note}</dd>}</div>
}

export function BranchNav({ label, links }: { label: string; links: readonly (readonly [string, string])[] }) {
  return <nav className="obs-branch" aria-label={label}>
    <span className="mono obs-branch-label">O / {label}</span>
    <div>{links.map(([path, title]) => <NavLink to={path} end key={path} className="mono">
      {({ isActive }) => <><Stop state={isActive ? 'current' : 'upcoming'} />{title}</>}
    </NavLink>)}</div>
  </nav>
}

export function Intro({ index, title, children, action }: { index: string; title: string; children: ReactNode; action?: ReactNode }) {
  return <header className="obs-intro">
    <div><p className="mono obs-kicker">{index}</p><h2>{title}</h2></div>
    <div className="obs-intro-aside">{children}{action}</div>
  </header>
}

export function NumericField({ label, value, limits, onChange, kind, unit }: {
  label: string; value: number; limits: readonly [number, number, number]; onChange: (value: number) => void; kind: Provenance; unit?: string
}) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const [min, max, step] = limits
  function save() {
    if (draft !== null && draft.trim() && Number.isFinite(Number(draft))) {
      onChange(Math.round(Math.max(min, Math.min(max, Number(draft)))))
    }
    setDraft(null)
  }
  return <div className="obs-input">
    <label htmlFor={id}>{label}{unit && <span className="mono"> / {unit}</span>}</label>
    <span className="obs-input-value"><input id={id} type="number" value={draft ?? value} min={min} max={max} step={step}
      onChange={(event) => setDraft(event.currentTarget.value)} onBlur={save}
      onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur() }} />
      <Prov kind={kind} /></span>
  </div>
}

export function ScaleBar({ value, tone = 'green' }: { value: number; tone?: 'green' | 'sage' | 'tan' | 'alert' }) {
  const reduced = useReducedMotion()
  return <span className="obs-scale" aria-hidden="true"><motion.span data-tone={tone} initial={false}
    animate={{ scaleX: Math.min(1, Math.max(0, value)) }} transition={{ duration: reduced ? 0 : .55, ease: [.2, .8, .2, 1] }} /></span>
}
