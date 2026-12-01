import { motion, useMotionValue, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from 'motion/react'
import type { MotionValue } from 'motion/react'
import { useEffect, useRef } from 'react'
import type { PointerEvent, ReactNode } from 'react'
import menloPhoto from '../assets/photos/menlo-room.jpg'
import foothillPhoto from '../assets/photos/foothill-group.jpg'
import { Button } from '../ui/Button'
import { CountUp } from '../ui/CountUp'
import { Prov } from '../ui/Prov'
import { RoutePath } from '../ui/RoutePath'
import { Stop } from '../ui/Stop'
import { Wordmark } from '../ui/Wordmark'
import './landing.css'

const origin = [151, 437] as const
const hub = [488, 307] as const
const trunk = `M${origin[0]} ${origin[1]}H266Q289 437 307 424L439 323Q459 307 488 307`
const branches = [
  { d: 'M488 307H580Q605 307 622 287L698 193H760', x: 760, y: 193 },
  { d: 'M488 307H749', x: 749, y: 307 },
  { d: 'M488 307H540Q558 307 575 323L658 406H760', x: 760, y: 406 },
  { d: 'M488 307V513Q488 532 506 532H621', x: 621, y: 532 },
]

function SignalMap({ progress, reduced }: { progress: MotionValue<number>; reduced: boolean }) {
  const trunkDraw = useTransform(progress, [.035, .53], [.001, 1])
  const hubReveal = useTransform(progress, [.43, .57], [0, 1])
  const branchDraw = useTransform(progress, [.56, .95], [.001, 1])
  const branchStop = useTransform(progress, [.87, .96], [0, 1])
  const trace = useTransform(progress, [0, .25, .9], [.1, .65, .85])
  const [x, y] = origin
  const [hx, hy] = hub
  const path = useRef<SVGPathElement>(null)
  const pointX = useMotionValue<number>(x)
  const pointY = useMotionValue<number>(y)
  useMotionValueEvent(trunkDraw, 'change', (fraction) => {
    if (!path.current || reduced) return
    const point = path.current.getPointAtLength(fraction * path.current.getTotalLength())
    pointX.set(point.x)
    pointY.set(point.y)
  })

  return (
    <svg className="signal-map" viewBox="0 0 820 720" aria-hidden="true">
      <g className="signal-grid">
        <path d="M62 78H786V627H62ZM62 194H786M62 306H786M62 418H786M62 530H786M184 78V627M306 78V627M428 78V627M550 78V627M672 78V627" />
        <path className="grid-cross" d={`M${x - 18} ${y}h36M${x} ${y - 18}v36`} />
      </g>
      <motion.path ref={path} d={trunk} className="signal-trunk" fill="none" style={reduced ? undefined : { pathLength: trunkDraw }} />
      <motion.g style={{ opacity: reduced ? 1 : trace }}>
        {branches.map((branch) => <motion.path key={branch.d} d={branch.d} className="signal-branch" fill="none" style={reduced ? undefined : { pathLength: branchDraw }} />)}
      </motion.g>
      <motion.g className="signal-terminals" style={{ opacity: reduced ? 1 : branchStop }}>
        {branches.map((branch) => <circle key={branch.y} cx={branch.x} cy={branch.y} r={5} />)}
      </motion.g>
      <motion.g style={{ opacity: reduced ? 1 : hubReveal }}>
        <circle cx={x} cy={y} r={6} className="signal-hub" />
        <circle cx={hx} cy={hy} r={24} className="signal-halo" />
        <circle cx={hx} cy={hy} r={11} className="signal-hub" />
        <text x="504" y="280" className="signal-label">CAMPUS STATION</text>
      </motion.g>
      <motion.circle cx={reduced ? hx : pointX} cy={reduced ? hy : pointY} r={23} className="signal-origin-halo" />
      <motion.circle cx={reduced ? hx : pointX} cy={reduced ? hy : pointY} r={5} className="signal-origin" />
    </svg>
  )
}

function Hero() {
  const section = useRef<HTMLElement>(null)
  const tour = useRef(false)
  const reduced = Boolean(useReducedMotion())
  const { scrollYProgress } = useScroll({ target: section, offset: ['start start', 'end end'] })
  const progress = useMotionValue(scrollYProgress.get())
  useMotionValueEvent(scrollYProgress, 'change', (value) => progress.set(value))
  const markMask = useTransform(progress, [.27, .69], ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'])
  const markOpacity = useTransform(progress, [.16, .36], [0, 1])
  const originLabel = useTransform(progress, [0, .22, .3], [1, 1, 0])
  const movingLabel = useTransform(progress, [.3, .35, .5, .57], [0, 1, 1, 0])
  const campusLabel = useTransform(progress, [.57, .64, .76, .83], [0, 1, 1, 0])
  const networkLabel = useTransform(progress, [.83, .93], [0, 1])
  const rail = useTransform(progress, [0, 1], [.025, 1])
  const parallaxX = useSpring(0, { stiffness: 360, damping: 36 })
  const parallaxY = useSpring(0, { stiffness: 360, damping: 36 })

  useEffect(() => {
    function skip(event: globalThis.KeyboardEvent) {
      if (event.key !== 'Escape' || !tour.current || document.querySelector('dialog[open]')) return
      tour.current = false
      section.current?.nextElementSibling?.scrollIntoView({ behavior: 'instant' })
    }
    window.addEventListener('keydown', skip)
    return () => window.removeEventListener('keydown', skip)
  }, [])

  function followPointer(event: PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType !== 'mouse') return
    const frame = event.currentTarget.getBoundingClientRect()
    parallaxX.set(((event.clientX - frame.left) / frame.width - .5) * 14)
    parallaxY.set(((event.clientY - frame.top) / frame.height - .5) * 14)
  }

  function moveAlongRoute() {
    if (!section.current) return
    const top = section.current.getBoundingClientRect().top + window.scrollY
    const distance = Math.max(section.current.offsetHeight - window.innerHeight, 0)
    tour.current = window.scrollY < top + distance * .4
    const next = tour.current ? top + distance * .96 : top + section.current.offsetHeight
    window.scrollTo({ top: next, behavior: reduced ? 'instant' : 'smooth' })
  }

  return (
    <section ref={section} className="intro" aria-labelledby="hero-title">
      <div className="intro-stage">
        <div className="intro-grid" onPointerMove={followPointer} onPointerLeave={() => { parallaxX.set(0); parallaxY.set(0) }}>
          <div className="intro-edition mono"><span className="edition-mark" /> From Next Generation Founders</div>
          <motion.div className="hero-diagram" style={reduced ? undefined : { x: parallaxX, y: parallaxY }}>
            <SignalMap progress={progress} reduced={reduced} />
            <div className="diagram-index mono" aria-hidden="true">
              <motion.span style={{ opacity: reduced ? 0 : originLabel }}><span /> An idea</motion.span>
              <motion.span style={{ opacity: reduced ? 0 : movingLabel }}><span /> En route</motion.span>
              <motion.span style={{ opacity: reduced ? 0 : campusLabel }}><span /> At the campus</motion.span>
              <motion.span style={{ opacity: reduced ? 1 : networkLabel }}><span /> The network</motion.span>
            </div>
          </motion.div>
          <div className="hero-copy">
            <div className="hero-wordmark" aria-hidden="true">
              <span className="mark-outline"><Wordmark /></span>
              <motion.span className="mark-fill" style={{ clipPath: reduced ? 'none' : markMask, opacity: reduced ? 1 : markOpacity }}><Wordmark /></motion.span>
            </div>
            <h1 id="hero-title" aria-label="Every idea deserves a way in."><span className="reveal-line"><span>Every idea</span></span><span className="reveal-line"><span>deserves a <strong className="accent-word">way in.</strong></span></span></h1>
            <p>From your first idea to something that changes your community.</p>
          </div>
          <div className="hero-footer">
            <button className="hero-scroll mono" type="button" onClick={moveAlongRoute}><span aria-hidden="true">↓</span> Follow the route</button>
            <span className="hero-coordinate mono" aria-hidden="true"><span>Idea</span><span className="rail-progress"><motion.i style={{ scaleX: reduced ? 1 : rail }} /></span><span>Network</span></span>
          </div>
        </div>
      </div>
    </section>
  )
}

function ChapterLabel({ number, name }: { number: string; name: string }) {
  return <p className="chapter-label mono"><Stop state="done" /><span>{number}</span><span>{name}</span></p>
}

function ChapterHeading({ id, lines }: { id: string; lines: ReactNode[] }) {
  const reduced = useReducedMotion()
  return (
    <motion.h2 id={id} initial={reduced ? false : 'before'} whileInView="after" viewport={{ once: true, amount: .65 }}
      variants={{ after: { transition: { staggerChildren: .055 } } }}>
      {lines.map((line, index) => <span className="chapter-mask" key={index}><motion.span
        variants={{ before: { y: '108%' }, after: { y: 0 } }}
        transition={{ duration: reduced ? 0 : .56, ease: [.2, .8, .2, 1] }}>{line}</motion.span></span>)}
    </motion.h2>
  )
}

function Access() {
  return (
    <section className="access chapter paper" aria-labelledby="access-title">
      <div className="chapter-frame">
        <ChapterLabel number="01" name="Access" />
        <div className="access-heading">
          <ChapterHeading id="access-title" lines={['Talent is everywhere.', <strong className="accent-word">Access isn’t.</strong>]} />
          <p>AI tools cost money. The first build can be hard to start alone. NGF brings credits and hands-on workshops to campus clubs.</p>
        </div>
        <div className="access-photos">
          <figure>
            <img src={menloPhoto} alt="Students attending the Next Generation Founders workshop at Menlo College" loading="lazy" />
            <figcaption><div><strong>Menlo College</strong><span>International Business Club · hosted by Crystal Romero</span></div><Prov kind="documented" /></figcaption>
          </figure>
          <figure>
            <img src={foothillPhoto} alt="Members of the Foothill Startup Club with the Next Generation Founders team" loading="lazy" />
            <figcaption><div><strong>Foothill College</strong><span>Startup Club · invited back for a second year</span></div><Prov kind="documented" /></figcaption>
          </figure>
        </div>
      </div>
    </section>
  )
}

function Agency() {
  return (
    <section className="agency chapter paper" aria-labelledby="agency-title">
      <div className="chapter-frame">
        <ChapterLabel number="02" name="Agency" />
        <div className="agency-body">
          <div className="agency-copy">
            <ChapterHeading id="agency-title" lines={['Make a ', <strong className="accent-word">first version.</strong>]} />
            <p>Maya works nights. She builds a way to find study partners who are still up when she gets off work.</p>
            <div className="agency-profile mono">Maya / Sample student <Prov kind="synthetic" /></div>
          </div>
          <figure className="project-sheet">
            <figcaption className="mono"><span>Project draft / Maya</span><Prov kind="synthetic" /></figcaption>
            <div className="project-sketch">
              <div className="project-name">NightShift<span>.</span></div>
              <p>Study together.<br />Even after hours.</p>
              <svg viewBox="0 0 160 87" aria-hidden="true">
                <RoutePath d="M5 74h46l48-57h56" draw={false} />
                <circle cx="5" cy="74" r="4" /><circle cx="101" cy="17" r="8" /><circle cx="155" cy="17" r="4" />
              </svg>
            </div>
            <div className="project-foot mono"><span>Problem</span><span aria-hidden="true">→</span><span>First build</span><span aria-hidden="true">→</span><span>Feedback</span></div>
          </figure>
        </div>
      </div>
    </section>
  )
}

function Impact() {
  return (
    <section className="impact chapter dark" aria-labelledby="impact-title">
      <div className="chapter-frame">
        <ChapterLabel number="03" name="Impact" />
        <div className="impact-body">
          <figure className="impact-figure">
            <svg viewBox="0 0 560 400" role="img" aria-label="A line from one builder branches out to peers and mentors.">
              <path className="impact-grid" d="M38 39H524V361H38ZM38 119H524M38 200H524M38 280H524M159 39V361M281 39V361M402 39V361" />
              <RoutePath d="M69 200H208L317 92H492M208 200H492M208 200L317 308H492" draw={false} />
              <circle className="impact-origin" cx="69" cy="200" r="6" />
              <circle cx="208" cy="200" r="15" />
              <circle cx="370" cy="92" r="7" /><circle cx="370" cy="200" r="7" /><circle cx="370" cy="308" r="7" />
              <circle cx="492" cy="92" r="6" /><circle cx="492" cy="200" r="6" /><circle cx="492" cy="308" r="6" />
              <text x="69" y="241">BUILDER</text><text x="323" y="337">PEERS</text><text x="490" y="337" textAnchor="end">MENTORS</text>
            </svg>
            <figcaption className="mono">How a project can travel <Prov kind="illustrative" /></figcaption>
          </figure>
          <div className="impact-copy">
            <ChapterHeading id="impact-title" lines={['One build.', <strong className="accent-word">More builders.</strong>]} />
            <p>Maya can share what she made and how she made it. The next student has a place to start.</p>
          </div>
        </div>
      </div>
    </section>
  )
}

function Renewal() {
  return (
    <section className="renewal chapter paper" aria-labelledby="renewal-title">
      <div className="chapter-frame">
        <ChapterLabel number="04" name="Renewal" />
        <ChapterHeading id="renewal-title" lines={['When you leave,', <strong className="accent-word">the route stays.</strong>]} />
        <div className="renewal-body">
          <ol className="handoff-line" aria-label="Illustrative campus leadership handoff">
            <li><Stop state="done" /><span>Start a workshop</span></li>
            <li><Stop state="done" /><span>Save what worked</span></li>
            <li><Stop state="upcoming" /><span>Prepare the next lead</span></li>
          </ol>
          <div><p>Leave your club contacts and workshop plan to the next lead. They can run the next session without starting over.</p><Prov kind="illustrative" /></div>
        </div>
      </div>
    </section>
  )
}

function Traction() {
  return (
    <aside className="traction paper" aria-labelledby="traction-title">
      <div className="chapter-frame">
        <h2 className="mono" id="traction-title">NGF’s work so far <span> / </span> Documented traction</h2>
        <dl className="traction-strip">
          <div><dt>Students reached<br /><small>NGF team count</small></dt><dd><CountUp value={300} /><Prov kind="documented" /></dd></div>
          <div><dt>Colleges</dt><dd><CountUp value={20} /><Prov kind="documented" /></dd></div>
          <div><dt>AI credits distributed</dt><dd><CountUp value={5000} prefix="$" /><Prov kind="documented" /></dd></div>
          <div><dt>Technology partner</dt><dd>Lovable <Prov kind="documented" /></dd></div>
        </dl>
      </div>
    </aside>
  )
}

export function Landing() {
  return (
    <main id="main-content" className="landing">
      <Hero />
      <Access />
      <Agency />
      <Impact />
      <Renewal />
      <Traction />
      <footer className="landing-end dark" aria-labelledby="end-title">
        <div className="chapter-frame">
          <p className="chapter-label mono"><Stop state="current" /> The next stop</p>
          <ChapterHeading id="end-title" lines={['A future where every', <>campus is an <strong className="accent-word">on-ramp.</strong></>]} />
          <div className="end-actions">
            <Button to="/student" magnetic>Start your route <span aria-hidden="true">↗</span></Button>
            <Button to="/present" variant="quiet">Present <span aria-hidden="true">↗</span></Button>
          </div>
          <div className="end-credit mono"><span>On-Ramp by Next Generation Founders</span><span>Ignite / Access / Community</span></div>
        </div>
      </footer>
    </main>
  )
}
