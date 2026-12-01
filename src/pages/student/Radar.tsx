import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { problems } from '../../data/problems'
import type { ProblemBrief } from '../../data/problems'
import { interests, timeBlocks } from '../../data/student'
import type { Category, Experience } from '../../data/student'
import { radarFit } from '../../engine/radar'
import { chooseProblem } from '../../state/studentActions'
import { useOnRamp } from '../../state/store'
import { Button } from '../../ui/Button'
import { Prov } from '../../ui/Prov'
import { diagramPath } from '../../ui/diagram'

const center = [344, 242] as const
const rings = [75, 108, 142, 176, 209]
const angles = [-155, -123, -90, -56, -23, 10, 40, 70, 108, 146, 174]
const snap = (value: number) => Math.round(value / 8) * 8

export function Radar() {
  const student = useOnRamp((state) => state.student)
  const reduced = useReducedMotion()
  const navigate = useNavigate()
  const [category, setCategory] = useState<Category | 'all'>(student.profile.hasIdea ? 'all' : student.profile.category)
  const [skill, setSkill] = useState<Experience>(student.profile.experience)
  const [minutes, setMinutes] = useState(student.minutesAvailable)
  const [brief, setBrief] = useState<ProblemBrief | null>(null)
  const [confirmSwitch, setConfirmSwitch] = useState(false)

  function start() {
    if (!brief) return
    if (Object.keys(student.routeProgress.completed).length && student.problemId !== brief.id && !confirmSwitch) {
      setConfirmSwitch(true)
      return
    }
    if (student.problemId !== brief.id) chooseProblem(brief)
    navigate('/student')
  }

  return <section className="student-content radar" aria-labelledby="radar-title">
    <div className="radar-header">
      <div><p className="mono route-kicker">Problem signals <Prov kind="illustrative" /></p><h2 id="radar-title">Find a problem.</h2><p>Look for a person to talk to before you decide what to build.</p></div>
      <div className="radar-filters">
        <label className="mono">Interest<select value={category} onChange={(event) => setCategory(event.target.value as typeof category)}><option value="all">All interests</option>{interests.map(([id, label]) => <option value={id} key={id}>{label}</option>)}</select></label>
        <label className="mono">Experience<select value={skill} onChange={(event) => setSkill(event.target.value as Experience)}><option value="none">New to building</option><option value="low">No-code experience</option><option value="code">Can code</option></select></label>
        <label className="mono">Time to start<select value={minutes} onChange={(event) => setMinutes(Number(event.target.value) as typeof minutes)}>{timeBlocks.map((time) => <option value={time} key={time}>{time} minutes</option>)}</select></label>
      </div>
    </div>
    <div className="radar-layout">
      <figure className="radar-instrument">
        <figcaption className="mono"><span>Signal field</span><span>Closer to center = better fit</span></figcaption>
        <svg viewBox="0 0 688 488" role="group" aria-label="Curated problems by fit. Use Tab to move between signals.">
          {rings.map((radius, index) => <rect key={radius} x={center[0] - radius} y={center[1] - radius} width={2 * radius} height={2 * radius}
            rx={radius * .30} transform={`rotate(45 ${center.join(' ')})`} className={`radar-ring ring-${index}`} />)}
          <path d="M32 242H656M344 24V464" className="radar-axis" />
          <circle cx={center[0]} cy={center[1]} r="7" className="radar-you" />
          <text x={center[0]} y={center[1] + 29} textAnchor="middle" className="radar-center-label">YOUR FIT</text>
          {problems.map((problem, index) => {
            const fit = radarFit(problem, category, skill, minutes)
            const angle = angles[index] * Math.PI / 180
            const radius = rings[4 - fit] + 18 + (index % 2) * 12
            const x = snap(center[0] + Math.cos(angle) * radius)
            const y = snap(center[1] + Math.sin(angle) * radius)
            const alignRight = x < 130 || (x > center[0] && x <= 545)
            const selected = problem.id === brief?.id
            const choose = () => { setBrief(problem); setConfirmSwitch(false) }
            return <g key={problem.id}>
              {selected && <motion.path key={`${x}-${y}`} d={diagramPath([center, [x, y]], 9)} className="radar-selected-path"
                initial={reduced ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: reduced ? 0 : .38 }} />}
              <motion.g role="button" tabIndex={0} aria-label={problem.label} aria-pressed={selected} className={`radar-signal ${selected ? 'radar-selected' : ''}`}
                initial={false} animate={{ x, y }} transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 33 }}
                onClick={choose} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); choose() } }}>
                <circle r="17" className="radar-hit" /><circle r={selected ? 10 : 7} className="radar-node" />
                <text x={alignRight ? 13 : -13} y="4" textAnchor={alignRight ? 'start' : 'end'}>{problem.label}</text>
              </motion.g>
            </g>
          })}
        </svg>
      </figure>
      <aside className="radar-brief" aria-label="Problem brief">
        <AnimatePresence mode="wait">
          <motion.div key={brief?.id ?? 'intro'} initial={reduced ? false : { opacity: 0, x: 7 }} animate={{ opacity: 1, x: 0 }}
            exit={reduced ? undefined : { opacity: 0, x: -7 }} transition={{ duration: reduced ? 0 : .18, ease: [.2, .8, .2, 1] }}>
            {brief ? <>
              <p className="mono route-kicker">Problem brief <Prov kind="illustrative" /></p><h3>{brief.title}</h3>
              <dl>
                <div><dt>Who’s affected</dt><dd>{brief.people}</dd></div>
                <div><dt>Questions to ask</dt><dd><ul>{brief.questions.map((question) => <li key={question}>{question}</li>)}</ul></dd></div>
                <div><dt>What’s been tried</dt><dd>{brief.tried}</dd></div>
                <div><dt>First field note</dt><dd>{brief.firstStep}</dd></div>
              </dl>
              {confirmSwitch && <p className="radar-confirm" role="status">This starts a new route and replaces your current milestone progress.</p>}
              <Button onClick={start}>{confirmSwitch ? 'Replace my route' : 'Start route from this problem'} <span aria-hidden="true">→</span></Button>
            </> : <>
              <p className="mono">No signal selected</p><h3>Pick a signal.</h3><p>Each point opens a brief: who’s affected, what to ask, and what you can try.</p>
            </>}
          </motion.div>
        </AnimatePresence>
      </aside>
    </div>
  </section>
}
