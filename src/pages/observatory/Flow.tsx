import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { flowReport, stages } from '../../engine/impact'
import { latestFinanceEffects } from '../../state/slices/finance'
import { selectCampus } from '../../state/slices/observatory'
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
  const [selected, setSelected] = useState(2)
  const campus = useOnRamp((state) => state.observatory.selectedCampus)
  const campuses = useOnRamp((state) => state.campuses)
  const cohort = useOnRamp((state) => state.cohort)
  const learner = useOnRamp((state) => state.student)
  const effects = useOnRamp((state) => latestFinanceEffects(state.events))
  const emit = useOnRamp((state) => state.emit)
  const reduced = useReducedMotion()
  const liveStages = cohort.filter((row) => campus === null || campus === row.campusId).map((row) => {
    const original = stageOrder.indexOf(row.stage) - 1
    if (row.id !== learner.profile.id || original < 0 || learner.profile.provenance !== 'synthetic') return original
    const completed = learner.routeProgress.completed
    let latest = original
    if (completed.Prototype) latest = Math.max(1, latest)
    if (completed.Prototype && learner.checkIns.some(({ checkpoint }) => checkpoint >= 7)) latest = Math.max(2, latest)
    if (completed.Validate && latest >= 2) latest = Math.max(3, latest)
    if (completed.Give && latest >= 3) latest = Math.max(4, latest)
    if (learner.mentorStatus === 'mentoring' && latest >= 4) latest = 5
    return latest
  })
  const flow = flowReport(campus, liveStages)
  const here = flow[selected]
  const base = flow[0].count || 1
  const pick = (i: number) => {
    if (i === selected) return
    setSelected(i)
    emit('observatory.stage.inspected', 'observatory', { stage: stages[i].label, campusId: campus })
  }
  return <section className="obs-content">
    <Intro index="Impact flow / workshop to mentorship" title="After the workshop">
      <p>Attendance is the first stop. Follow a synthetic cohort to see who builds again and where support could help.</p>
    </Intro>
    <div className="obs-strip">
      <label className="mono">Cohort scope <select value={campus ?? ''} onChange={(event) => selectCampus(useOnRamp.getState(), event.currentTarget.value || null)}>
        <option value="">All demo campuses</option>{campuses.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select></label>
      <span className="obs-strip-key mono">Line weight = participation <Prov kind="synthetic" /></span>
    </div>
    <figure className="obs-flow" aria-label="Synthetic cohort participation at successive stages">
      <div className="obs-flow-chart">
        <svg viewBox="0 0 1176 112" preserveAspectRatio="none" aria-hidden="true">
          <path d="M40 40H1000" className="obs-base-track" />
          {stations.slice(1).map((x, j) => {
            const n = j + 1
            return <g key={x}>
              <motion.path d={branch(x)} fill="none" stroke="var(--tan)" initial={false}
                animate={{ strokeWidth: 24 * flow[n].drop / base, opacity: n === selected ? 1 : .48 }} transition={{ duration: reduced ? 0 : .5 }} />
              <path d={`M${x - 11} 82v12`} stroke="var(--tan)" strokeWidth="2" opacity={flow[n].drop ? 1 : 0} />
              <motion.path d={`M${stations[j]} ${STEM}H${x}`} fill="none" stroke="var(--green)" initial={false}
                animate={{ strokeWidth: 4 + 24 * flow[n].count / base, opacity: flow[n].count ? 1 : 0 }} transition={{ duration: reduced ? 0 : .5 }} />
            </g>
          })}
          {stations.map((x, i) => <motion.circle key={x} cx={x} cy={STEM} r="9" stroke="var(--ink)" strokeWidth="2.5" initial={false}
            animate={{ fill: i === selected ? 'var(--signal)' : 'var(--cream)' }} transition={{ duration: reduced ? 0 : .22 }} />)}
        </svg>
        <div className="obs-flow-select">{stages.map(({ label }, i) => <button key={label} type="button" aria-pressed={i === selected} onClick={() => pick(i)}>
          <span className="obs-flow-name">{label}</span>
          <FigureValue value={flow[i].count} kind="synthetic" />
        </button>)}</div>
      </div>
      <figcaption className="obs-flow-key mono">{flow[0].count ? <><span><i /> Reached the stop</span><span><i /> Did not reach the next stop</span></> : <span>No demo participants at this campus</span>}</figcaption>
    </figure>
    <div className="obs-flow-detail" aria-live="polite">
      <div className="obs-detail-title"><p className="mono"><Stop state="current" /> Selected stop</p><h3>{stages[selected].label}</h3><p>{stages[selected].definition}</p></div>
      <dl className="obs-detail-data">
        <div><dt>{selected ? 'At previous stop' : 'Attendance base'}</dt><dd><FigureValue value={here.denominator} kind="synthetic" /></dd></div>
        <div><dt>{selected ? 'Made this stop' : 'Portion of base'}</dt><dd><FigureValue value={here.conversion === null ? null : here.conversion * 100} format={percent} kind="synthetic" /></dd></div>
        <div><dt>Did not reach this stop</dt><dd><FigureValue value={selected ? here.drop : null} kind="synthetic" /></dd></div>
      </dl>
      <div className="obs-detail-action"><p className="mono">Intervention</p><p>{stages[selected].intervention}</p></div>
    </div>
    {effects && <aside className="obs-source obs-forecast">
      <p className="mono">From the Financial Lab / current scenario</p>
      <p>Modeled continuation capacity: <FigureValue value={effects.continuationCapacity} kind="illustrative" /> builders. The synthetic cohort above does not change when assumptions change.</p>
    </aside>}
    <div className="obs-source"><Ripple match={(event) => event.source === 'student' && event.type === 'student.milestone.completed'} />
      Workshop attendance and progression here are synthetic examples plus demo cohort records. They are not NGF outcome counts.</div>
  </section>
}
