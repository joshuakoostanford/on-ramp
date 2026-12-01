import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { planExpansion } from '../../engine/replication'
import type { ExpansionBrief, ExpansionPlan } from '../../engine/replication'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { diagramPath } from '../../ui/diagram'
import { Prov } from '../../ui/Prov'
import { Timetable } from '../../ui/Ticket'

function NetworkExtension({ plan, source }: { plan?: ExpansionPlan; source: string }) {
  const reduced = useReducedMotion()
  const title = plan?.sourceName ?? source
  return <div className="replication-map">
    <p className="mono">Track diagram / Not geographic <Prov kind="illustrative" /></p>
    <svg viewBox="0 0 600 176" role="img" aria-label={plan ? title + ' connects to ' + plan.station.name : title + ' is ready to connect a new station'}>
      <path d={diagramPath([[0, 112], [152, 112], [248, 16], [600, 16]])} className="expansion-route-base" />
      {plan && <motion.path key={plan.station.id} d={diagramPath([[96, 112], [152, 112], [248, 16], [472, 16]])} className="expansion-route-extension"
        initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: .75, ease: [.2, .8, .2, 1] }} />}
      <circle cx="96" cy="112" r="12" className="expansion-origin" />
      <text x="96" y="154">{title}</text>
      {plan && <motion.g key={plan.station.id} initial={reduced ? false : { opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
        transition={{ delay: reduced ? 0 : .58, duration: .24 }}>
        <circle cx="472" cy="16" r="12" className="expansion-target" />
        <text x="576" y="60" textAnchor="end">{plan.station.name.length > 35 ? plan.station.name.slice(0, 32) + '…' : plan.station.name}</text>
        <text x="576" y="85" textAnchor="end" className="svg-note">ILLUSTRATIVE STATION</text>
      </motion.g>}
    </svg>
    {plan ? <p role="status"><strong>{plan.station.name}</strong> is in the shared network. This is an illustrative plan, not a confirmed workshop.</p>
      : <p>Pick an established campus and name the station it will help start.</p>}
  </div>
}

export function ReplicationStudio() {
  const campuses = useOnRamp((s) => s.campuses)
  const plans = useOnRamp((s) => s.campusExpansions)
  const commit = useOnRamp((s) => s.commit)
  const [planId, setPlan] = useState(plans.at(-1)?.station.id)
  const [brief, setBrief] = useState<ExpansionBrief>({ sourceId: 'foothill', target: '', focus: 'Help first-time builders test a campus idea.', attendance: 24 })
  const [error, setError] = useState(false)
  const plan = plans.find(({ station }) => station.id === planId)
  const sourceName = campuses.find(({ id }) => id === brief.sourceId)?.name ?? 'Origin campus'
  function change<K extends keyof ExpansionBrief>(key: K, value: ExpansionBrief[K]) {
    setBrief({ ...brief, [key]: value })
    setError(false)
  }
  return <section className="campus-content">
    <header className="campus-heading">
      <div><p className="mono campus-eyebrow">Expansion desk / Replication kit</p><h2>Add the next station.</h2><p>Start with a campus that has hosted. Leave the new team a plan they can run.</p></div>
      {plans.length > 1 && <label className="campus-field">Saved plans<select value={planId} onChange={(e) => setPlan(e.target.value)}>
        {plans.map(({ station }) => <option key={station.id} value={station.id}>{station.name}</option>)}
      </select></label>}
    </header>
    <div className="campus-split">
      <form className="campus-panel campus-form" onSubmit={(e) => {
        e.preventDefault()
        const next = planExpansion(useOnRamp.getState().campuses, brief)
        if (!next) { setError(true); return }
        commit('campus.replication.station.added', 'campus', { campusId: next.station.id, sourceId: next.sourceId, name: next.station.name, provenance: 'illustrative' },
          ({ campuses, campusExpansions }) => ({
            campuses: campuses.some(({ id }) => id === next.station.id) ? campuses.map((campus) => campus.id === next.station.id ? next.station : campus) : [...campuses, next.station],
            campusExpansions: [...campusExpansions, next],
          }))
        setPlan(next.station.id)
        setBrief({ ...brief, target: '' })
      }}>
        <h3 className="campus-plate mono">Expansion brief <Prov kind="illustrative" /></h3>
        <div className="campus-fields">
          <label>Established campus<select value={brief.sourceId} onChange={(e) => change('sourceId', e.target.value)}>
            {campuses.filter(({ status }) => status === 'documented-active').map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select></label>
          <label>New campus<input required maxLength={64} value={brief.target} onChange={(e) => change('target', e.target.value)} placeholder="Campus name" /></label>
          <label>Expected attendance<input type="number" required min="1" max="120" value={brief.attendance || ''} onChange={(e) => change('attendance', e.target.valueAsNumber)} /></label>
          <label>Workshop objective<textarea required value={brief.focus} onChange={(e) => change('focus', e.target.value)} rows={2} /></label>
          {error && <p role="alert">Use a new or prospective campus and give it a workshop objective.</p>}
          <Button type="submit">Generate plan and add station →</Button>
        </div>
      </form>
      <div className="campus-panel"><h3 className="campus-plate mono">Network extension</h3><NetworkExtension plan={plan} source={sourceName} /></div>
    </div>
    {plan && <div className="campus-panel expansion-plan">
      <h3 className="campus-plate mono">{plan.station.name} / Expansion plan <Prov kind="illustrative" /></h3>
      <div className="expansion-plan-body">
        <Timetable caption={plan.curriculum.title} headings={['Curriculum stop', 'Minutes', 'Activity']}
          rows={plan.curriculum.modules.map(({ title, minutes, exercise }) => [title, minutes, exercise])} />
        <dl className="campus-register">
          <div><dt>Outreach draft</dt><dd>{plan.outreach}</dd></div>
          <div><dt>Resources to secure</dt><dd>{plan.resources.map(({ amount, label }) => amount + ' ' + label).join(' / ')}</dd></div>
          <div><dt>Launch timeline</dt><dd><ul>{plan.timeline.map((item) => <li key={item}>{item}</li>)}</ul></dd></div>
          <div><dt>Measure after launch</dt><dd><ul>{plan.measurement.map((item) => <li key={item}>{item}</li>)}</ul></dd></div>
        </dl>
      </div>
    </div>}
  </section>
}
