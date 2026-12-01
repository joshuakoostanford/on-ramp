import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { financeEffects, modelFinance } from '../../engine/finance'
import { flowReport, hasFollowUpBuild, stages } from '../../engine/impact'
import { inputsFor } from '../../state/slices/finance'
import { inspectFlowStage, selectCampus } from '../../state/slices/observatory'
import { useOnRamp } from '../../state/store'
import { diagramPath } from '../../ui/diagram'
import { Prov } from '../../ui/Prov'
import { Ripple } from '../../ui/Ripple'
import { Stop } from '../../ui/Stop'
import { FigureValue, Intro, percent } from './Readouts'

const stageOrder = ['registered', 'attended', 'first-project', 'continued', 'validated', 'contribution', 'mentoring']
const stations = stages.map((_, i) => 40 + 192 * i)
const STEM = 40
const branch = (x: number) => diagramPath([[x - 128, STEM], [x - 104, STEM], [x - 56, 88], [x - 12, 88]], 10)

export function Flow() {
  const stageFile = useRef<HTMLDetailsElement>(null)
  const selected = useOnRamp((state) => state.observatory.flowStage ?? 2)
  const campus = useOnRamp((state) => state.observatory.selectedCampus)
  const campuses = useOnRamp((state) => state.campuses)
  const cohort = useOnRamp((state) => state.cohort)
  const learner = useOnRamp((state) => state.student)
  const finance = useOnRamp((state) => state.finance)
  const events = useOnRamp((state) => state.events)
  const effects = Object.values(finance.shocks).some((status) => status > 0)
    ? financeEffects(modelFinance(inputsFor(finance), finance.shocks)) : null
  const reduced = useReducedMotion()
  const entered = useRef(false)
  useEffect(() => { const timer = window.setTimeout(() => { entered.current = true }, 1400); return () => window.clearTimeout(timer) }, [])
  const enter = (i: number) => ({ duration: reduced ? 0 : entered.current ? .5 : .7, delay: reduced || entered.current ? 0 : .15 + i * .13, ease: [.215, .61, .355, 1] as const })
  const liveStages = cohort.filter((row) => campus === null || campus === row.campusId).map((row) => {
    const original = stageOrder.indexOf(row.stage === 'mentoring' && !row.mentorDelivered ? 'validated' : row.stage) - 1
    if (row.id !== learner.profile.id || row.campusId !== learner.profile.campusId || original < 0 || learner.profile.provenance !== 'synthetic') return original
    const completed = learner.routeProgress.completed
    let latest = original
    if (completed.Prototype) latest = Math.max(1, latest)
    if (completed.Prototype && hasFollowUpBuild(events, row.id, learner.project.id, completed.Prototype.day)) latest = Math.max(2, latest)
    if (completed.Validate && latest >= 2) latest = Math.max(3, latest)
    if (completed.Give && latest >= 3) latest = Math.max(4, latest)
    if (row.mentorDelivered) latest = 5
    return latest
  })
  const flow = flowReport(campus, liveStages)
  const here = flow[selected]
  const base = flow[0].count || 1
  return <section className="obs-content participation-study">
    <Intro title="Workshop participation" />
    <div className="obs-strip">
      <label className="mono">Campus <select value={campus ?? ''} onChange={(event) => selectCampus(useOnRamp.getState(), event.currentTarget.value || null)}>
        <option value="">All demo campuses</option>{campuses.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <span className="obs-strip-key mono"><span>Line weight = participation</span><Prov kind="synthetic" /></span>
    </div>
    <figure className="obs-flow" aria-label="Synthetic cohort participation at successive stages">
      <div className="obs-flow-chart">
        <svg data-motion="own" viewBox="0 0 1176 112" preserveAspectRatio="none" aria-hidden="true">
          <path d="M40 40H1000" className="obs-base-track" />
          {stations.slice(1).map((x, j) => {
            const n = j + 1
            return <g key={x}>
              <motion.path d={branch(x)} fill="none" stroke="var(--tan)" initial={reduced ? false : { strokeWidth: 0, opacity: 0 }}
                animate={{ strokeWidth: 24 * flow[n].drop / base, opacity: n === selected ? 1 : .48 }} transition={enter(j + .6)} />
              <path d={`M${x - 11} 82v12`} stroke="var(--tan)" strokeWidth="2" opacity={flow[n].drop ? 1 : 0} />
              <motion.path d={`M${stations[j]} ${STEM}H${x}`} fill="none" stroke="var(--green)" initial={reduced ? false : { strokeWidth: 0, opacity: 0 }}
                animate={{ strokeWidth: 4 + 24 * flow[n].count / base, opacity: flow[n].count ? 1 : 0 }} transition={enter(j)} />
              {!reduced && flow[n].count > 0 && <path d={`M${stations[j]} ${STEM}H${x}`} className="obs-stream" style={{ '--i': j, strokeWidth: 1.5 + 7 * flow[n].count / base } as CSSProperties} />}
              {!reduced && flow[n].drop > 0 && <path d={branch(x)} className="obs-stream obs-stream--drop" style={{ '--i': j, strokeWidth: 1 + 6 * flow[n].drop / base } as CSSProperties} />}
            </g>
          })}
          {stations.map((x, i) => <motion.circle key={x} cx={x} cy={STEM} r="9" stroke="var(--ink)" strokeWidth="2.5" initial={false}
            className="obs-node" style={{ '--i': i } as CSSProperties}
            animate={{ fill: i === selected ? 'var(--signal)' : 'var(--cream)' }} transition={{ duration: reduced ? 0 : .22 }} />)}
          {!reduced && <circle key={selected} cx={stations[selected]} cy={STEM} r="9" className="obs-ping" />}
        </svg>
        {selected > 0 && here.denominator > 0 && <span className="obs-branch-loss" style={{ left: `${(stations[selected] - 10) / 1176 * 100}%` }}>
          <FigureValue key={here.denominator} value={here.drop} format={(value) => `${Math.round(value)} / ${here.denominator}`} kind="synthetic" />
        </span>}
        <div className="obs-flow-select">{stages.map(({ label }, i) => <button key={label} type="button" aria-pressed={i === selected} onClick={() => {
          inspectFlowStage(useOnRamp.getState(), i, label)
          if (stageFile.current) stageFile.current.open = true
        }}>
          <span className="obs-flow-name">{label}</span>
          <span className="flow-level" aria-hidden="true"><i style={{ transform: `scaleX(${flow[i].count / base})` }}/></span>
          <FigureValue value={flow[i].count} kind="synthetic" />
        </button>)}</div>
      </div>
      <figcaption className="obs-flow-key mono">{flow[0].count ? <><span><i /> Reached stage</span><span><i /> Did not advance</span></> : <span>No demo participants at this campus</span>}</figcaption>
    </figure>
    <details className="studio-fold" ref={stageFile}><summary>{stages[selected].label} · stage record</summary>
    <div className="obs-flow-detail" aria-live="polite">
      <div className="obs-detail-title"><p className="mono"><Stop state="current" /> Selected stage</p><h3>{stages[selected].label}</h3><p>{stages[selected].definition}</p></div>
      <dl className="obs-detail-data">
        <div><dt>{selected ? 'At previous stage' : 'Attendance base'}</dt><dd><FigureValue value={here.denominator} kind="synthetic" /></dd></div>
        <div><dt>{selected ? 'Reached this stage' : 'Portion of base'}</dt><dd><FigureValue value={here.conversion === null ? null : here.conversion * 100} format={percent} kind="synthetic" /></dd></div>
        <div><dt>Did not reach this stage</dt><dd><FigureValue value={selected ? here.drop : null} kind="synthetic" /></dd></div>
      </dl>
      <div className="obs-detail-action"><p className="mono">Intervention</p><p>{stages[selected].intervention}</p></div>
    </div>
    </details>
    <details className="studio-fold"><summary>Cohort sources{effects && ' & financial scenario'}</summary>
    {effects && <aside className="obs-forecast">
      <p className="mono">Financial Lab / network-wide scenario</p>
      <p><FigureValue value={effects.unserved} kind="illustrative" /> waitlisted · <FigureValue value={effects.continuationCapacity} kind="illustrative" /> continuing builders</p>
      <p>The operating scenario does not change the cohort below.</p>
    </aside>}
    <div className="obs-source"><Ripple match={(event) => event.source === 'student' && event.type === 'student.milestone.completed'} />
      Flow includes <FigureValue value={flow[0].count - liveStages.filter((stage) => stage >= 0).length} kind="synthetic" /> fixed example attendees and <FigureValue value={liveStages.filter((stage) => stage >= 0).length} kind="synthetic" /> live demo attendees in this scope. The longitudinal ledger uses the fixed example cohort only.</div>
    </details>
  </section>
}
