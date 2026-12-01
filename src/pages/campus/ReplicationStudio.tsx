import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { planExpansion } from '../../engine/replication'
import type { ExpansionBrief, ExpansionPlan } from '../../engine/replication'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { diagramPath } from '../../ui/diagram'
import { Prov } from '../../ui/Prov'
import { Timetable } from '../../ui/Ticket'
import { loadExpansionDraft, openCampusWorkshop } from './commands'

function NetworkExtension({ plans, sources, joining, selected }: {
  plans: ExpansionPlan[]; sources: { id: string; name: string }[]; joining?: string; selected?: string
}) {
  const reduced = useReducedMotion()
  const joined = plans.find(({ station }) => station.id === joining)
  let height = 48
  const groups = sources.map((source) => {
    const origin = height
    const branches = plans.filter(({ sourceId }) => sourceId === source.id)
    height += Math.max(0, branches.length - 1) * 56 + 80
    return { source, origin, branches }
  })
  return <div className="replication-map">
    <p className="mono replication-diagram-label">Track diagram / Not geographic <Prov kind="illustrative" /></p>
    <svg viewBox={`0 0 768 ${height - 45}`} role="img"
      aria-label={plans.length ? plans.map(({ sourceName, station }) => sourceName + ' connects to ' + station.name).join('; ') : 'No expansion connections yet'}>
      {groups.map(({ source, origin, branches }) => <g key={'source-' + source.id}>
        {branches.length === 0 && <path d={`M32 ${origin} H144`} className="expansion-route-base" />}
        {branches.length > 1 && <path d={`M32 ${origin} V${origin + (branches.length - 1) * 56 - 24}`} className="expansion-route-trunk" />}
        {branches.map(({ station }, index) => {
          const y = origin + index * 56
          const d = diagramPath(index === 0 ? [[32, y], [272, y]] : [[32, y - 24], [56, y], [272, y]])
          return <motion.path key={'edge-' + station.id} data-expansion-edge={station.id} d={d} className="expansion-route-extension"
            initial={joining === station.id && !reduced ? { pathLength: 0 } : false}
            animate={{ pathLength: 1 }} transition={{ duration: .72, ease: [.2, .8, .2, 1] }} />
        })}
        <circle cx="32" cy={origin} r="10" className="expansion-origin" />
        <text x="32" y={origin - 19} className="svg-note">{source.name}</text>
        {branches.map(({ station }, index) => {
          const y = origin + index * 56
          return <g key={'station-' + station.id} className={selected === station.id ? 'expansion-selected' : undefined}>
            <title>{station.name} · Illustrative station</title>
            <circle cx="272" cy={y} r="10" className={'expansion-target' + (joining === station.id ? ' expansion-joined' : '')} />
            <text x="294" y={y + 6}>{station.name.length > 45 ? station.name.slice(0, 42) + '…' : station.name}</text>
          </g>
        })}
      </g>)}
    </svg>
    <div className="replication-network-notice">
      <p className="mono">Saved connections <Prov kind="illustrative" /></p>
      <strong className="mono">{plans.length}</strong>
      <p role="status">{joined ? <><strong>{joined.station.name}</strong> joined from {joined.sourceName}. Its workshop is not confirmed.</> :
        plans.length ? 'The branches show saved plans, not confirmed workshops.' : 'Pick an established campus and name the station it will help start.'}</p>
    </div>
  </div>
}

export function ReplicationStudio() {
  const campuses = useOnRamp((s) => s.campuses)
  const plans = useOnRamp((s) => s.campusExpansions)
  const live = useOnRamp((s) => s.campusLive)
  const commit = useOnRamp((s) => s.commit)
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const [joining, setJoining] = useState<string>()
  const [brief, setBrief] = useState<Omit<ExpansionBrief, 'sourceId'>>({ target: '', focus: 'Help first-time builders test a campus idea.', attendance: 24 })
  const [error, setError] = useState(false)
  const sources = campuses.filter(({ status }) => status === 'documented-active')
  const requested = params.get('campus')
  const sourceId = sources.find(({ id }) => id === requested)?.id ?? 'foothill'
  const plan = plans.find(({ station }) => station.id === (params.get('plan') ?? requested)) ?? plans.at(-1)
  function change<K extends keyof typeof brief>(key: K, value: (typeof brief)[K]) {
    setBrief({ ...brief, [key]: value })
    setError(false)
  }
  return <section className="campus-content replication-studio">
    <header className="campus-heading">
      <div><h2>Campus replication</h2><p>Start from a campus that has hosted a workshop.</p></div>
      {plans.length > 1 && <label className="campus-field">Saved plans<select value={plan?.station.id} onChange={(e) => setParams({ campus: sourceId, plan: e.target.value }, { replace: true })}>
        {plans.map(({ station }) => <option key={station.id} value={station.id}>{station.name}</option>)}
      </select></label>}
    </header>
    <div className="campus-panel"><h3 className="campus-plate mono">Network extension</h3>
      <NetworkExtension plans={plans} sources={sources} joining={joining} selected={plan?.station.id} />
    </div>
    <div className="campus-split replication-work">
      <form className="campus-panel campus-form" onSubmit={(e) => {
        e.preventDefault()
        const next = planExpansion(useOnRamp.getState().campuses, { ...brief, sourceId })
        if (!next) { setError(true); return }
        commit('campus.replication.station.added', 'campus', { campusId: next.station.id, sourceId: next.sourceId, name: next.station.name, provenance: 'illustrative' },
          ({ campuses, campusExpansions }) => ({
            campuses: campuses.some(({ id }) => id === next.station.id) ? campuses.map((campus) => campus.id === next.station.id ? next.station : campus) : [...campuses, next.station],
            campusExpansions: [...campusExpansions, next],
          }))
        setJoining(next.station.id)
        setParams({ campus: sourceId, plan: next.station.id }, { replace: true })
        setBrief({ ...brief, target: '' })
      }}>
        <h3 className="campus-plate mono">Expansion brief <Prov kind="illustrative" /></h3>
        <div className="campus-fields">
          <label>Established campus<select value={sourceId} onChange={(e) => {
            setError(false)
            setParams({ ...(plan ? { plan: plan.station.id } : {}), campus: e.target.value }, { replace: true })
          }}>
            {sources.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select></label>
          <label>New campus<input required maxLength={64} value={brief.target} onChange={(e) => change('target', e.target.value)} placeholder="Campus name" /></label>
          <label>Expected attendance<input type="number" required min="1" max="120" value={brief.attendance || ''} onChange={(e) => change('attendance', e.target.valueAsNumber)} /></label>
          <label>Workshop objective<textarea required value={brief.focus} onChange={(e) => change('focus', e.target.value)} rows={2} /></label>
          {error && <p role="alert">Use a new or prospective campus and give it a workshop objective.</p>}
          <Button type="submit">Generate plan and add station →</Button>
        </div>
      </form>
      {plan && <div className="campus-panel expansion-plan">
        <h3 className="campus-plate mono">{plan.station.name} / Expansion plan <Prov kind="illustrative" /></h3>
        <div className="expansion-plan-actions">
          <div className="campus-inline">
            <Button variant="quiet" onClick={() => {
              if (loadExpansionDraft(plan.station.id)) navigate('/campus?expansion=' + encodeURIComponent(plan.station.id))
            }}>Edit in Composer</Button>
            <Button variant="quiet" to={'/campus/kit/expansion/' + plan.station.id}>Export kit</Button>
            <Button onClick={() => {
              if (!openCampusWorkshop(plan.station.id, plan.curriculum)) return
              const session = useOnRamp.getState().campusLive
              navigate('/campus/live?session=' + encodeURIComponent(session?.id ?? ''))
            }}>{live && !live.closed ? 'Close saved workshop and run at' : 'Run at'} {plan.station.name}</Button>
          </div>
          {live && !live.closed && <p>Running this plan closes {live.program.title} at {campuses.find(({ id }) => id === live.campusId)?.name ?? 'the saved campus'}.</p>}
        </div>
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
    </div>
  </section>
}
