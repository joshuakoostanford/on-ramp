import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { financialBaseline } from '../../data/financials'
import { longitudinal, modelMultiplier, multiplierDefaults, theory, theoryReport } from '../../engine/impact'
import type { MultiplierInputs } from '../../engine/impact'
import { changeTheoryLink, setMultiplier } from '../../state/slices/observatory'
import { useOnRamp } from '../../state/store'
import { diagramPath } from '../../ui/diagram'
import { FlapBoard } from '../../ui/FlapBoard'
import { Prov } from '../../ui/Prov'
import { ServiceNotice } from '../../ui/ServiceNotice'
import { Stop } from '../../ui/Stop'
import { FigureValue, Intro, NumericField, Readout, ScaleBar, dollarRate } from './Readouts'

export function Longitudinal() {
  return <section className="obs-content">
    <Intro index="Longitudinal impact / measurement ledger" title="Look past the room">
      <p>Track what students do after a workshop. Keep documented history, example records and proposed targets in separate columns.</p>
    </Intro>
    <aside className="obs-evidence">
      <p className="mono">Documented history <Prov kind="documented" /></p>
      <p>Menlo and Foothill hosted workshops. Foothill invited NGF back. No longitudinal cohort results are documented in the project sources.</p>
    </aside>
    <table className="obs-ledger obs-longitudinal">
      <caption className="sr-only">Synthetic outcome examples and projected targets</caption>
      <thead><tr><th scope="col">Indicator / denominator</th><th scope="col">Example cohort <Prov kind="synthetic" /></th><th scope="col">Model target <Prov kind="projected" /></th></tr></thead>
      <tbody>{longitudinal.map(({ metric, synthetic, target, basis, count, base }) => <tr key={metric}>
        <th scope="row">{metric}{/^[0-9]/.test(metric) && <Prov kind="illustrative" />}<small>{basis}</small></th>
        <td><div className="obs-trend-result"><span>{synthetic} <Prov kind="synthetic" /></span><ScaleBar value={count / base} /></div></td>
        <td><span>{target} <Prov kind="projected" /></span></td>
      </tr>)}
      <tr><th scope="row">Cost per continuing builder<small>Cash expenses divided by continuing builders</small></th>
        <td><span>Not observed</span></td><td><FigureValue value={financialBaseline.cashExpenses / (financialBaseline.annualSlots * .5)} format={dollarRate} kind="projected" /></td></tr></tbody>
    </table>
    <p className="obs-source">Targets are planning examples, not commitments. The cost target uses baseline cash expense and the continuation target before resource constraints.</p>
  </section>
}

export function Theory() {
  const failed = useOnRamp((state) => state.observatory.failed ?? null)
  const [focus, setFocus] = useState(2)
  const [restored, setRestored] = useState(false)
  const counts = theoryReport(failed ?? [])
  const reduced = useReducedMotion()
  const active = theory[focus]
  const muted = !counts[focus]
  return <section className="obs-content">
    <Intro index="Theory of change / dependency diagram" title="Test the weakest link">
      <p>Break a connection to see what stops downstream. The numbers illustrate dependencies; they are not estimates of impact.</p>
    </Intro>
    <div className="obs-strip"><span className="mono">Select a link to interrupt or restore</span><span className="obs-strip-key mono">Modeled units <Prov kind="illustrative" /></span></div>
    <div className="obs-theory" aria-label="Theory of change dependencies">
      {counts.map((count, i) => {
        const broken = failed?.includes(i)
        const stage = theory[i]?.from ?? theory[theory.length - 1].to
        return <div className="obs-theory-unit" key={stage}>
          <div className="obs-theory-stop" data-off={!count}><Stop state={!count ? 'upcoming' : i === focus ? 'current' : 'done'} />
            <h3>{stage}</h3><FigureValue value={count} kind="illustrative" /></div>
          {i < theory.length && <button type="button" className="obs-theory-link" aria-label={`${stage} to ${theory[i].to}`} aria-pressed={Boolean(broken)}
            onClick={() => { setFocus(i); setRestored(Boolean(broken)); changeTheoryLink(useOnRamp.getState(), i) }}>
            <motion.span className="obs-theory-rail" data-broken={broken} initial={false}
              animate={{ scaleX: broken ? .52 : 1, opacity: broken || counts[i + 1] ? 1 : .24 }}
              transition={{ duration: reduced ? 0 : .45, delay: reduced || broken ? 0 : i * .05 }} />
            <span className="mono">{broken ? 'Restore' : 'Interrupt'}</span>
          </button>}
        </div>
      })}
    </div>
    {(Boolean(failed?.length) || restored) && <ServiceNotice key={failed?.join(',') || 'open'} kind={failed?.length ? 'change' : 'restored'}>
      {failed?.length ? `${theory[Math.min(...failed)].to} and all stops after it lose their inputs in this model.` : 'All modeled connections are open again.'}
    </ServiceNotice>}
    <div className="obs-model-detail">
      <div><p className="mono">Link under inspection</p><h3>{active.from} → {active.to}</h3>
        <p>{muted ? 'An earlier interruption has already stopped this link.' : active.assumption}</p></div>
      <div><p className="mono">What is known</p><p>{active.evidence}</p></div>
      <div><p className="mono">What to measure</p><p>{active.measure}</p>
        <p className="obs-method">Illustrative pass-through: <FigureValue kind="illustrative" value={active.pass * 100} format={formatPct} /></p></div>
    </div>
  </section>
}
const formatPct = (n: number) => `${Math.round(n)}%`
const multiplierFields: { key: keyof MultiplierInputs; title: string; range: readonly [number, number, number] }[] = [
  { key: 'mentors', title: 'Peer mentors', range: [0, 16, 1] },
  { key: 'hours', title: 'Hours per mentor', range: [0, 80, 1] },
  { key: 'hoursPerBuilder', title: 'Hours per builder', range: [1, 12, 1] },
  { key: 'kits', title: 'Available workshop kits', range: [0, 8, 1] },
  { key: 'hosts', title: 'Ready campus hosts', range: [0, 8, 1] },
]
const rowY = [40, 88, 136, 184, 232, 280, 328, 376]
const fork = (y: number) => diagramPath([[104, 208], [192, 208], [192 + Math.abs(y - 208), y], [440, y]], 12)

export function Multiplier() {
  const inputs = useOnRamp((state) => state.observatory.multiplier) ?? multiplierDefaults
  const model = modelMultiplier(inputs)
  const reduced = useReducedMotion()
  return <section className="obs-content">
    <Intro index="Impact multiplier / peer capacity" title="A mentor has limits">
      <p>One builder can help the next. Time, kits and people to host workshops determine how far that support reaches in a single cycle.</p>
    </Intro>
    <div className="obs-model-split">
      <section className="obs-controls" aria-label="Multiplier assumptions">
        <div className="obs-strip"><span className="mono">Set the assumptions</span><Prov kind="illustrative" /></div>
        {multiplierFields.map(({ key, title, range }) => <NumericField key={key} label={title} value={inputs[key]} limits={range}
          kind="illustrative" onChange={(value) => setMultiplier(useOnRamp.getState(), key, value)} />)}
        <p className="obs-source">The origin keeps capacity for four builders before the relay opens. Each new campus needs the same minimum, a host and a kit <Prov kind="illustrative" />. Demand is capped at eight builders per campus <Prov kind="illustrative" />.</p>
      </section>
      <div>
        <figure className="obs-fork">
          <figcaption className="mono">Campus relay <Prov kind="illustrative" /><span>Filled termini are ready for this cycle</span></figcaption>
          <svg viewBox="0 0 552 416" aria-hidden="true">
            {rowY.map((y, i) => <g key={y}>
              <path d={fork(y)} fill="none" stroke="#617468" strokeWidth="3" />
            </g>)}
            {rowY.map((y, i) => <g key={y}>
              <motion.path d={fork(y)} fill="none" stroke="var(--sage)" strokeWidth="5" initial={false}
                animate={{ pathLength: i < model.addedCampuses ? 1 : 0, opacity: i < model.addedCampuses ? 1 : 0 }}
                transition={{ duration: reduced ? 0 : .6, delay: reduced ? 0 : i * .025 }} />
              <circle cx="440" cy={y} r="8" fill={i < model.addedCampuses ? 'var(--sage)' : 'var(--ink)'} stroke="var(--cream)" strokeWidth="2" />
              <text x="464" y={y + 4}>{i < model.addedCampuses ? 'READY' : 'IDLE'}</text>
            </g>)}
            <path d="M40 208H104" stroke="var(--sage)" strokeWidth="8" />
            <circle cx="40" cy="208" r="10" fill="var(--signal)" stroke="var(--ink)" strokeWidth="2" />
            <text x="35" y="184">ORIGIN</text>
          </svg>
          <FlapBoard text={model.addedCampuses ? 'Relay open' : 'Origin only'} />
        </figure>
        <dl className="obs-readouts">
          <Readout label="Available mentor hours" value={model.hoursAvailable} kind="illustrative" />
          <Readout label="Builders supported" value={model.builders} kind="illustrative" />
          <Readout label="New campuses" value={model.addedCampuses} kind="illustrative" />
        </dl>
        <p className="obs-source">Unused builder capacity: <FigureValue value={model.unusedCapacity} kind="illustrative" />. No automatic growth is assumed after this cycle.</p>
      </div>
    </div>
  </section>
}
