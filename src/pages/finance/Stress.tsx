import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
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

const diagramRows = [56, 112, 168, 224]
const destinations = ['/campus', '/finance', '/mission', '/observatory']
const labels = ['Campus network', 'Cash projection', 'Delivery resources', 'Student pathways']
const signedWhole = (value: number) => `${value > 0 ? '+' : ''}${integer(value)}`
const signedCash = (value: number) => `${value > 0 ? '+' : ''}${dollars(value)}`

export function Stress() {
  const finance = useOnRamp((state) => state.finance)
  const latest = useOnRamp((state) => latestFinanceShock(state.events))
  const [focus, setFocus] = useState<ShockId>(() => shockOptions.find(({ id }) => finance.shocks[id])?.id ?? 'sponsor')
  const reduced = useReducedMotion()
  const inputs = inputsFor(finance)
  const before = modelFinance(inputs)
  const now = modelFinance(inputs, finance.shocks)
  const active = shockOptions.filter(({ id }) => (finance.shocks[id] ?? 0) > 0)
  const status = finance.shocks[focus] ?? 0
  const candidate = shockOptions.find(({ id }) => id === focus)!
  const preview = status === 1 ? modelFinance(inputs, { ...finance.shocks, [focus]: 2 }) : undefined
  const affected = [before.campuses !== now.campuses || before.workshops !== now.workshops, before.surplus !== now.surplus,
    before.volunteerHours !== now.volunteerHours || before.creditGap !== now.creditGap || before.workshopCapacity !== now.workshopCapacity,
    before.builders !== now.builders || before.waitlisted !== now.waitlisted]
  const effects = [
    { label: 'Workshops delivered', prior: before.workshops, value: now.workshops },
    { label: 'Cash balance', prior: before.surplus, value: now.surplus, cash: true },
    { label: 'Unfunded credits', prior: before.creditGap, value: now.creditGap, cash: true },
    { label: 'Continuing builders', prior: before.builders, value: now.builders },
  ]
  return <section className="obs-content finance-stress">
    <Intro index="Sustainability stress test / interruption panel" title="When service changes">
      <p>Apply an interruption and follow it through the network. Compare each response with the same operating plan before the shock.</p>
    </Intro>
    <div className="obs-strip"><span className="mono">Scenario controls</span><span className="obs-strip-key mono">All outcomes are modeled <Prov kind="illustrative" /></span></div>
    <div className="finance-stress-layout">
      <section className="finance-levers" aria-label="Scenario switches">
        {shockOptions.map(({ id, label }) => {
          const applied = finance.shocks[id] ?? 0
          return <button type="button" key={id} aria-pressed={applied > 0} data-focused={id === focus}
            onClick={() => { setFocus(id); setFinanceShock(useOnRamp.getState(), id, applied ? 0 : 1) }}>
            <Stop state={applied ? 'current' : 'upcoming'} /><span>{label}</span><small className="mono">{applied === 2 ? 'Mitigated' : applied ? 'On' : 'Off'}</small>
          </button>
        })}
        {active.length > 1 && <div className="finance-review">
          <label className="mono" htmlFor="stress-review">Review active shock</label>
          <select id="stress-review" value={status > 0 ? focus : ''} onChange={(event) => {
            const id = event.currentTarget.value as ShockId
            if (!id) return
            setFocus(id)
            useOnRamp.getState().emit('finance.shock.inspected', 'finance', { id })
          }}><option value="">Choose interruption</option>{active.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select>
        </div>}
        <p className="obs-source">Shocks stack. Switch one off to remove its effects and any mitigation applied to it.</p>
      </section>
      <figure className="finance-signal" aria-label="How a shock reaches each modeled environment">
        <figcaption className="mono">Operations relay <FlapBoard text={active.length ? 'Service change' : 'Service steady'} /></figcaption>
        <div className="finance-relay">
          <svg viewBox="0 0 440 280" preserveAspectRatio="none" aria-hidden="true">
            <path d="M32 140H144" stroke="var(--sage)" strokeWidth="8" />
            {diagramRows.map((y, i) => {
              const path = diagramPath([[144, 140], [224, 140], [224 + Math.abs(y - 140), y], [426, y]], 13)
              return <g key={y}>
                <path d={path} fill="none" stroke="#6f8075" strokeWidth="4" />
                <motion.path d={path} fill="none" stroke="#e5482d" strokeWidth="7" initial={false}
                  animate={{ pathLength: affected[i] ? 1 : 0, opacity: affected[i] ? 1 : 0 }}
                  transition={{ duration: reduced ? 0 : .58, delay: reduced ? 0 : i * .1 }} />
                <circle cx="426" cy={y} r="8" fill={affected[i] ? '#e5482d' : 'var(--cream)'} stroke="var(--ink)" strokeWidth="2" />
              </g>
            })}
            {latest && !reduced && <motion.circle key={latest.id} cx="32" cy="140" r="12" fill="none" stroke="var(--signal)"
              initial={{ opacity: 1, scale: 1 }} animate={{ opacity: 0, scale: 3 }} transition={{ duration: .72 }} />}
            <circle cx="32" cy="140" r="9" fill="var(--signal)" stroke="var(--ink)" strokeWidth="2" />
          </svg>
          <div className="finance-relay-stops">{effects.map(({ label, prior, value, cash }, i) => <div key={label}>
            <Link to={destinations[i]}>{labels[i]} ↗</Link>
            <span>{label} <FigureValue value={value} format={cash ? dollars : integer} kind="illustrative" />
              {prior !== value && <span className="finance-delta" aria-label="Change from before shock"><FigureValue value={value - prior} format={cash ? signedCash : signedWhole} kind="illustrative" /></span>}</span>
          </div>)}</div>
        </div>
        <div className="finance-relay-foot mono"><span>Campuses <FigureValue value={now.campuses} kind="illustrative" /></span><span>Waitlist <FigureValue value={now.waitlisted} kind="illustrative" /></span><span>Volunteer hours <FigureValue value={now.volunteerHours} kind="illustrative" /></span></div>
      </figure>
    </div>
    {status > 0 ? <ServiceNotice kind="change" key={`${focus}-${status}`}>
      <p><strong>{status === 1 ? candidate.loss : `Mitigation in use: ${candidate.recovery}.`}</strong> {candidate.tradeoff}</p>
      {preview && <div className="finance-recovery"><Button onClick={() => setFinanceShock(useOnRamp.getState(), focus, 2)}>{candidate.recovery}</Button>
        <p>After recovery: <FigureValue value={preview.surplus} format={dollars} kind="illustrative" /> cash balance,
          {' '}<FigureValue value={preview.builders} kind="illustrative" /> continuing builders.</p></div>}
      {status === 2 && <p>The original shock still applies. The diagram includes the remaining effects.</p>}
    </ServiceNotice> : latest?.type === 'finance.shock.cleared' ? <ServiceNotice kind="restored">That interruption is cleared. Any other active shocks still apply.</ServiceNotice> : null}
  </section>
}
