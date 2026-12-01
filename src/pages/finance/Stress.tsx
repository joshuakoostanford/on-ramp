import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { modelFinance, shockOptions } from '../../engine/finance'
import type { ShockId } from '../../engine/finance'
import { inputsFor, latestFinanceShock, setFinanceShock } from '../../state/slices/finance'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { diagramPath } from '../../ui/diagram'
import { FlapBoard } from '../../ui/FlapBoard'
import { Prov } from '../../ui/Prov'
import { ServiceNotice } from '../../ui/ServiceNotice'
import { Stop } from '../../ui/Stop'
import { FigureValue, Intro, dollars, integer } from '../observatory/Readouts'

const diagramRows = [40, 120, 208, 288]
const destinations = ['/campus', '/finance', '/mission', '/observatory']
const labels = ['Campus network', 'Cash projection', 'Delivery resources', 'Student pathways']
const signedWhole = (value: number) => `${value > 0 ? '+' : ''}${integer(value)}`
const signedCash = (value: number) => `${value > 0 ? '+' : ''}${dollars(value)}`
const relayTime = 760
type Model = ReturnType<typeof modelFinance>

const relayRows = (model: Model) => [
  [{ label: 'Campuses', value: model.campuses }, { label: 'Workshops', value: model.workshops }],
  [{ label: 'Cash balance', value: model.surplus, cash: true }],
  [{ label: 'In-kind support', value: model.inKindSupport, cash: true }, { label: 'Unfunded credits', value: model.creditGap, cash: true },
    { label: 'Volunteer hours', value: model.volunteerHours }],
  [{ label: 'Builders', value: model.builders }, { label: 'Waitlisted', value: model.waitlisted }],
]

export function Stress() {
  const finance = useOnRamp((state) => state.finance)
  const latest = useOnRamp((state) => latestFinanceShock(state.events))
  const [selected, setFocus] = useState<ShockId>('sponsor')
  const reduced = useReducedMotion()
  const [hot, setHot] = useState<number | null>(null)
  const inputs = inputsFor(finance)
  const before = modelFinance(inputs)
  const now = modelFinance(inputs, finance.shocks)
  const active = shockOptions.filter(({ id }) => (finance.shocks[id] ?? 0) > 0)
  const focus = active.find(({ id }) => id === selected)?.id ?? active[0]?.id ?? selected
  const status = finance.shocks[focus] ?? 0
  const candidate = shockOptions.find(({ id }) => id === focus)!
  const preview = status === 1 ? modelFinance(inputs, { ...finance.shocks, [focus]: 2 }) : undefined
  const initialShock = useRef(latest?.id)
  const [settledShock, settle] = useState(latest?.id)
  const settledModel = useRef(now)
  const relaying = !reduced && latest?.id !== settledShock
  useEffect(() => {
    if (!relaying) {
      settledModel.current = modelFinance(inputsFor(finance), finance.shocks)
      return
    }
    const timer = window.setTimeout(() => {
      settle(latest?.id)
    }, relayTime)
    return () => window.clearTimeout(timer)
  }, [finance, latest?.id, relaying])
  const baselineRows = relayRows(before)
  const nowRows = relayRows(now)
  const affected = nowRows.map((row, i) => row.some(({ value }, j) => value !== baselineRows[i][j].value))
  const displayed = relayRows(relaying ? settledModel.current : now)
  const localShock = latest && latest.id !== initialShock.current
  const recoveryDeltas = preview && [
    { label: 'cash balance', delta: preview.surplus - now.surplus, format: signedCash },
    { label: 'waitlisted', delta: preview.waitlisted - now.waitlisted, format: signedWhole },
    { label: 'unfunded credits', delta: preview.creditGap - now.creditGap, format: signedCash },
    { label: 'continuing builders', delta: preview.builders - now.builders, format: signedWhole },
    { label: 'campuses', delta: preview.campuses - now.campuses, format: signedWhole },
    { label: 'workshops', delta: preview.workshops - now.workshops, format: signedWhole },
  ].filter(({ delta }) => delta !== 0)
  return <section className="obs-content finance-stress">
    <Intro title="Sustainability stress test" />
    <div className="finance-stress-layout">
      <section className="finance-levers" aria-label="Scenario switches">
        {shockOptions.map(({ id, label }) => {
          const applied = finance.shocks[id] ?? 0
          return <button type="button" key={id} aria-pressed={applied > 0} data-focused={id === focus}
            onClick={() => { if (!applied) setFocus(id); setFinanceShock(useOnRamp.getState(), id, applied ? 0 : 1) }}>
            <Stop state={applied ? 'current' : 'upcoming'} /><span>{label}</span><small className="mono">{applied === 2 ? 'Mitigated' : applied ? 'On' : 'Off'}</small>
          </button>
        })}
        {active.length > 1 && <div className="finance-review">
          <label className="mono" htmlFor="stress-review">Review active shock</label>
          <select id="stress-review" value={focus} onChange={(event) => {
            const id = event.currentTarget.value as ShockId
            if (!id) return
            setFocus(id)
            useOnRamp.getState().emit('finance.shock.inspected', 'finance', { id })
          }}>{active.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select>
        </div>}
      </section>
      <figure className="finance-signal" aria-label="How a shock reaches each modeled environment">
        <figcaption className="mono"><span>Scenario effects <Prov kind="illustrative" /></span><FlapBoard text={active.length ? 'Shocks active' : 'Baseline'} /></figcaption>
        <div className="finance-relay">
          <svg data-motion="own" viewBox="0 0 232 320" aria-hidden="true">
            <path d="M24 160H64" stroke="var(--sage)" strokeWidth="8" pathLength={1} className="relay-draw" />
            {diagramRows.map((y, i) => {
              const path = diagramPath([[64, 160], [88, 160], [88 + Math.abs(y - 160), y], [216, y]], 12)
              return <g key={y} className="relay-branch" data-hot={hot === i} style={{ '--i': i } as CSSProperties}>
                <path d={path} fill="none" stroke="#6f8075" strokeWidth="4" pathLength={1} className="relay-draw relay-base" />
                <motion.path d={path} fill="none" stroke="#e5482d" strokeWidth="7" initial={false}
                  animate={{ pathLength: affected[i] ? 1 : 0, opacity: affected[i] ? 1 : 0 }}
                  transition={{ duration: relaying ? .48 : 0, delay: relaying ? .18 + i * .025 : 0 }} />
                {!reduced && <path d={path} className="relay-stream" data-live={affected[i]} />}
                <motion.circle cx="216" cy={y} r="8" stroke="var(--ink)" strokeWidth="2" initial={false} className="relay-node"
                  animate={{ fill: affected[i] ? '#e5482d' : 'var(--cream)' }}
                  transition={{ duration: relaying ? .04 : 0, delay: relaying ? .66 + i * .025 : 0 }} />
              </g>
            })}
            {localShock && !reduced && <motion.circle key={latest.id} cx="24" cy="160" r="12" fill="none" stroke="var(--signal)"
              initial={{ opacity: 1, scale: 1 }} animate={{ opacity: 0, scale: 1.9 }} transition={{ duration: .32 }} />}
            <circle cx="24" cy="160" r="9" fill="var(--signal)" stroke="var(--ink)" strokeWidth="2" />
          </svg>
          <div className="finance-relay-stops">{displayed.map((row, i) => <div key={labels[i]} data-hot={hot === i} style={{ '--i': i } as CSSProperties}
            onPointerEnter={() => setHot(i)} onPointerLeave={() => setHot(null)} onFocus={() => setHot(i)} onBlur={() => setHot(null)}>
            <Link to={destinations[i]}>{labels[i]} ↗</Link>
            <div className="finance-branch-readouts">{row.filter(({ value }, j) => i !== 2 || j === 0 || value !== baselineRows[i][j].value)
              .map(({ label, value, cash }) => {
                const delta = value - baselineRows[i].find((item) => item.label === label)!.value
                return <div className="finance-branch-metric" key={label}><span>{label}</span> <FigureValue value={value} format={cash ? dollars : integer} kind="illustrative" />
                  {delta !== 0 && <span className="finance-delta" aria-label="Change from before shock"><FigureValue value={delta} format={cash ? signedCash : signedWhole} kind="illustrative" /></span>}</div>
              })}</div>
          </div>)}</div>
        </div>
        <div className="finance-relay-foot mono">{(relaying ? settledModel.current : now).cashCovered ? 'Modeled capacity · not actual delivery' : 'Unfunded plan · capacity assumes the cash gap is closed'}</div>
      </figure>
    </div>
    {status > 0 ? <ServiceNotice kind="change" key={`${focus}-${status}`}>
      <p><strong>{status === 1 ? candidate.loss : `Mitigation in use: ${candidate.recovery}.`}</strong> {candidate.tradeoff}</p>
      {recoveryDeltas && <div className="finance-recovery"><Button onClick={() => setFinanceShock(useOnRamp.getState(), focus, 2)}>{candidate.recovery}</Button>
        <p className="mono">Change if applied</p><ul>{recoveryDeltas.map(({ label, delta, format }) => <li key={label}>
          <FigureValue value={delta} format={format} kind="illustrative" /> {label}
        </li>)}{preview?.builders === now.builders && <li>Builders stay at <FigureValue value={now.builders} kind="illustrative" /></li>}</ul></div>}
      {status === 2 && <p>The shock remains active after mitigation.</p>}
    </ServiceNotice> : latest?.type === 'finance.shock.cleared' ? <ServiceNotice kind="restored">All shocks cleared.</ServiceNotice> : null}
  </section>
}
