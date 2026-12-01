import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { toolById } from '../../data/tools'
import { fits, optimize, resources, summarize, workshopOffers } from '../../engine/allocator'
import type { Objective, Pool } from '../../engine/allocator'
import { defaultWeights, expansionCandidates, explainMovement, factors, rankCampuses } from '../../engine/expansion'
import type { Factor } from '../../engine/expansion'
import { allocationState, withWeight } from '../../state/slices/mission'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { Prov } from '../../ui/Prov'
import { ServiceNotice } from '../../ui/ServiceNotice'
import { ConsoleHeading, Reading } from './Console'

const factorNames: Record<Factor, string> = {
  need: 'Student access need', reach: 'Potential reach', relationships: 'Campus relationships', leadership: 'Leadership availability',
  travel: 'Ease of travel', volunteers: 'Volunteer capacity', recurrence: 'Recurring program',
}
const objectives: Record<Objective, { label: string; metric: string }> = {
  reach: { label: 'Maximize reach', metric: 'Student slots' },
  access: { label: 'Prioritize limited access', metric: 'Limited-access slots' },
  continuation: { label: 'Support continued building', metric: 'Follow-up slots' },
  equity: { label: 'Spread campus coverage', metric: 'Campuses served' },
}
const resourceNames: Record<typeof resources[number], string> = {
  credits: 'AI credits', volunteerHours: 'Volunteer hours', mentorHours: 'Mentor hours', kits: 'Workshop kits',
}
const objectiveKeys = Object.keys(objectives) as Objective[]

export function Expansion() {
  const weights = useOnRamp((state) => state.mission.weights)
  const commit = useOnRamp((state) => state.commit)
  const ranking = rankCampuses(expansionCandidates, weights)
  const [previous, setPrevious] = useState(ranking)
  const [selected, setSelected] = useState<string>()
  const selectedRow = ranking.find(({ id }) => id === selected) ?? ranking[0]
  const reduced = useReducedMotion()

  function changeWeight(factor: Factor, weight: number) {
    setPrevious(ranking)
    commit('mission.expansion.weighted', 'mission', { factor, weight }, ({ mission }) => ({ mission: withWeight(mission, factor, weight) }))
  }

  return <section>
    <ConsoleHeading label="Planning desk" title="Expansion intelligence">Set the priorities. See which campuses move, and what to verify before calling.</ConsoleHeading>
    <div className="mc-workbench mc-expansion">
      <section className="mc-bank" aria-labelledby="weight-title">
        <header className="mc-bank-title"><h3 id="weight-title">Priority levers</h3><Prov kind="illustrative" /></header>
        {factors.map((factor) => <label className="mc-lever" key={factor}>
          <span>{factorNames[factor]}</span><Reading>{weights[factor]}</Reading>
          <input type="range" aria-label={factorNames[factor]} min={0} max={5} value={weights[factor]}
            onChange={(event) => changeWeight(factor, Number(event.target.value))} />
        </label>)}
        <Button variant="quiet" className="mc-reset" onClick={() => {
          setPrevious(ranking)
          commit('mission.expansion.weights.reset', 'mission', null, ({ mission }) => ({ mission: { ...mission, weights: { ...defaultWeights } } }))
        }}>Reset priorities</Button>
      </section>
      <div className="mc-stack">
        <section className="mc-bank mc-priority-board" aria-labelledby="rank-title">
          <header className="mc-bank-title"><h3 id="rank-title">Candidate order</h3><span className="mono mc-muted">Not a launch decision</span></header>
          <p className="mc-priority-status" aria-live="polite">{ranking[0].scored ? <>Top candidate <strong>{ranking[0].name}</strong></> : <strong>Unscored tie · no active priorities</strong>}</p>
          <ol className="mc-rank-list">
            {ranking.map(({ id, name, score, scored, unknown, contributions }, index) => {
              const move = explainMovement(previous, ranking, id)
              return <motion.li layout={reduced ? false : 'position'} key={id} transition={{ type: 'spring', stiffness: 345, damping: 36 }}>
                <button type="button" aria-pressed={id === selectedRow.id} className="mc-rank-row" onClick={() => {
                  setSelected(id)
                  useOnRamp.getState().emit('mission.expansion.candidate.inspected', 'mission', { campusId: id })
                }}>
                  <span className="mc-rank-position">{scored ? <Reading>{String(index + 1).padStart(2, '0')}</Reading> : '—'}</span>
                  <span><strong>{name}</strong><small>{move ? `${move.direction > 0 ? 'Rose above' : 'Fell below'} ${move.comparedWith} as ${factorNames[move.factor].toLowerCase()} ${move.weight > move.oldWeight ? 'rose' : 'fell'}.` :
                    scored ? `Top factor: ${factorNames[contributions[0].factor].toLowerCase()}` : 'No scored factors'}</small></span>
                  <span className="mc-row-verify">{unknown[0]} unverified</span>
                  <span className="mc-score">{scored ? <Reading>{score.toFixed(1)}</Reading> : 'Unscored'}</span>
                </button>
              </motion.li>
            })}
          </ol>
        </section>
        <div className="mc-audit">
          <div><p className="mono mc-kicker">Verify before outreach</p><h3>{selectedRow.name}</h3><p>{selectedRow.unknown.join(' · ')}</p>
            <Link to={`/mission?campus=${selectedRow.id}`} className="mc-text-link">Locate campus →</Link></div>
          <div><p className="mono mc-kicker">Weighted point contributions</p>
            <ul>{selectedRow.contributions.filter(({ points }) => points > 0).map(({ factor, points }) => <li key={factor}>{factorNames[factor]} <Reading>{points.toFixed(1)}</Reading></li>)}</ul>
            {!selectedRow.scored && <p>Raise a weight to score candidates.</p>}
          </div>
        </div>
        <p className="mc-muted">Scores use illustrative ratings, not observed campus data. Each rating contributes in proportion to its share of the total weight.</p>
      </div>
    </div>
  </section>
}

function ResourceGauge({ label, value, total }: { label: string; value: number; total: number }) {
  return <div className="mc-gauge">
    <p className="mono">{label}</p><Reading>{value} / {total}</Reading>
    <div className="mc-gauge-track" aria-hidden="true"><i style={{ transform: `scaleX(${total ? value / total : 0})` }} /></div>
  </div>
}

export function Allocation() {
  const mission = useOnRamp((state) => state.mission)
  const org = useOnRamp((state) => state.org)
  const commit = useOnRamp((state) => state.commit)
  const [feedback, setFeedback] = useState<ReactNode>(null)
  const pool = org.pools
  const disrupted = mission.preCutCredits !== null
  const plan = summarize(workshopOffers, mission.selected)
  const optimized = objectiveKeys.map((objective) => ({ objective, plan: optimize(workshopOffers, pool, objective) }))

  function apply(action: Parameters<typeof allocationState>[2]) {
    const next = allocationState(org, mission, action)
    if (!next) {
      const offer = action.type === 'toggle' && workshopOffers.find(({ id }) => id === action.id)
      if (offer) {
        const over = resources.filter((resource) => plan.used[resource] + offer.cost[resource] > pool[resource])
        setFeedback(`${offer.name} does not fit. Release ${over.map((resource) => resourceNames[resource].toLowerCase()).join(' and ')} first.`)
      }
      return
    }
    setFeedback(null)
    const recovering = action.type === 'shock' && next.mission.preCutCredits === null
    const type = action.type === 'shock' ? recovering ? 'credits.restored' : 'credits.cut' :
      action.type === 'toggle' ? 'workshop.toggled' : action.type === 'objective' ? 'objective.changed' : 'optimized'
    commit(`mission.allocation.${type}`, 'mission', {
      objective: next.mission.objective, campusIds: next.mission.selected, creditLimit: next.org.pools.credits,
    }, () => next)
    if (recovering) setFeedback(<ServiceNotice kind="restored">The original credit pool is back. The plan was recalculated.</ServiceNotice>)
  }

  const before = mission.cutPlan && summarize(workshopOffers, mission.cutPlan.before)
  const after = mission.cutPlan && summarize(workshopOffers, mission.cutPlan.after)
  const changed = before && after && {
    retained: workshopOffers.filter(({ id }) => before.selected.includes(id) && after.selected.includes(id)),
    dropped: workshopOffers.filter(({ id }) => before.selected.includes(id) && !after.selected.includes(id)),
    added: workshopOffers.filter(({ id }) => !before.selected.includes(id) && after.selected.includes(id)),
  }
  const paper = toolById('paper')

  return <section>
    <ConsoleHeading label="Dispatch desk" title="Resource allocation">Assign workshop packages within a fixed pool. Compare what each objective leaves out.</ConsoleHeading>
    {disrupted && <ServiceNotice kind="change">
      <p>AI credits: <Reading>{mission.preCutCredits} → {pool.credits}</Reading>{before && after &&
        <> · Estimated workshop slots: <Reading>{before.reach} → {after.reach}</Reading></>}</p>
      {changed ? <div className="mc-cut-detail">
        <dl>{([['Kept', changed.retained], ['Dropped', changed.dropped], ['Added', changed.added]] as const).map(([label, offers]) =>
          <div key={label}><dt>{label}</dt><dd>{offers.map(({ name }) => name).join(', ') || 'None'}</dd></div>)}</dl>
        {!!changed.dropped.length && paper?.publicFree && <p><strong>Free workflow for {changed.dropped.map(({ name }) => name).join(' and ')}</strong><br />
          Use {paper.name.toLowerCase()} to sketch and test with a partner. {paper.limitations} This does not replace a hosted build or restore the estimated slots.</p>}
      </div> : <p>The plan was recalculated. No pre-cut workshop selection was saved.</p>}
    </ServiceNotice>}
    <div className="mc-register" aria-label="Resource pools">{resources.map((key) => <ResourceGauge key={key} label={resourceNames[key]} value={plan.used[key]} total={pool[key]} />)}</div>
    <div className="mc-workbench mc-allocation">
      <div className="mc-bank">
        <header className="mc-bank-title"><h3>Workshop switches</h3><span className="mono mc-muted">{mission.mode === 'manual' ? 'Manual' : 'Optimized'} plan</span></header>
        <table className="mc-table mc-manual">
          <thead><tr><th scope="col">Campus / slot estimate</th>{resources.map((key) => <th key={key} scope="col" title={resourceNames[key]}>{key === 'volunteerHours' ? 'Volunteer' : key === 'mentorHours' ? 'Mentor' : resourceNames[key]}</th>)}<th scope="col">Dispatch</th></tr></thead>
          <tbody>{workshopOffers.map(({ id, name, cost, reach }) => {
            const selected = mission.selected.includes(id)
            const canFit = fits(Object.fromEntries(resources.map((key) => [key, plan.used[key] + cost[key]])) as Pool, pool)
            return <tr key={id} data-selected={selected}>
              <th scope="row">{name}<small><Reading>{reach} slots</Reading></small></th>
              {resources.map((key) => <td key={key}><Reading>{cost[key]}</Reading></td>)}
              <td><button type="button" className="mc-toggle" data-limited={!selected && !canFit} aria-pressed={selected}
                aria-label={`${selected ? 'Release' : 'Allocate'} ${name}`} onClick={() => apply({ type: 'toggle', id })}>{selected ? 'Set' : 'Open'}</button></td>
            </tr>
          })}</tbody>
        </table>
        <div className="mc-bank-note" role="status">{feedback ?? 'Each switch reserves one complete workshop package.'}</div>
      </div>
      <div className="mc-stack">
        <section className="mc-bank mc-objectives" aria-labelledby="aim-title">
          <header className="mc-bank-title"><h3 id="aim-title">Dispatch objective</h3></header>
          <div className="mc-objective-options">{objectiveKeys.map((objective) => <label className="mc-objective" key={objective}>
            <input type="radio" name="mc-objective" checked={mission.objective === objective} onChange={() => apply({ type: 'objective', objective })} />{objectives[objective].label}
          </label>)}</div>
          <div className="mc-action-row"><Button onClick={() => apply({ type: 'optimize' })}>Optimize plan</Button>
            <Button variant="quiet" className={disrupted ? '' : 'mc-cut'} onClick={() => apply({ type: 'shock' })}>{disrupted ? 'Restore credits' : 'Simulate credit cut'}</Button></div>
        </section>
        <section className="mc-bank" aria-labelledby="trade-title">
          <header className="mc-bank-title"><h3 id="trade-title">Tradeoffs</h3></header>
          <table className="mc-table mc-metrics">
            <thead><tr><th scope="col">Measure</th><th scope="col">Active</th><th scope="col">Best possible</th></tr></thead>
            <tbody>{optimized.map(({ objective, plan: ideal }) => <tr key={objective} data-selected={mission.objective === objective}>
              <th scope="row">{objectives[objective].metric}</th><td><Reading>{plan[objective]}</Reading></td><td><Reading>{ideal[objective]}</Reading></td>
            </tr>)}</tbody>
          </table>
          <p className="mc-bank-note">Best values come from separate feasible plans. They need not be attainable together.</p>
        </section>
      </div>
    </div>
  </section>
}
