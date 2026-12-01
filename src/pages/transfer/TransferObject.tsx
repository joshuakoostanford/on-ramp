import { useEffect, useRef } from 'react'
import type { CSSProperties, PointerEvent } from 'react'
import { workspaces } from '../../ui/Workspaces'
import foothill from '../../assets/photos/foothill-group-print.webp'

/** The print is an 8 × 8 contact sheet of the same engraving at different
 * angles. Registering it to the stock keeps it sharp even with WebGL absent. */
export function TransferObject({ selected, turn }: { selected: number; turn: (direction: number) => void }) {
  const camera = useRef<HTMLDivElement>(null)
  const drag = useRef<number | null>(null)
  const pointer = useRef(0)
  const suppressClick = useRef(false)

  useEffect(() => {
    const surface = camera.current
    if (!surface) return
    const print = surface.querySelector<HTMLElement>('[data-front="true"] .fan-engraving')
    if (!print) return
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let start = 0
    let near = false
    let previous = -1
    let tilt = 0
    function draw(now: number) {
      if (!surface || !print) return
      if (!start) start = now
      const travel = Math.max(0, Math.min(1, window.scrollY / innerHeight))
      const step = (selected * 10 + Math.floor((now - start) / 130 + tilt * 6 + travel * 24) + 64) % 64
      if (step !== previous) {
        print.style.backgroundPosition = `${(step % 8) * 100/7}% ${Math.floor(step/8) * 100/7}%`
        previous = step
      }
      const delta = pointer.current - tilt
      if (Math.abs(delta) > .002) {
        tilt += delta * .13
        surface.style.setProperty('--tilt', tilt.toFixed(3))
      }
      frame = requestAnimationFrame(draw)
    }
    function sync() {
      cancelAnimationFrame(frame)
      if (near && !document.hidden && !reduce.matches) frame = requestAnimationFrame(draw)
      else {
        surface?.style.removeProperty('--tilt')
        print?.style.removeProperty('background-position')
        previous = -1
      }
    }
    const observer = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; sync() })
    observer.observe(surface)
    reduce.addEventListener('change', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      reduce.removeEventListener('change', sync)
      document.removeEventListener('visibilitychange', sync)
      print.style.removeProperty('background-position')
    }
  }, [selected])

  function follow(event: PointerEvent<HTMLButtonElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    pointer.current = Math.max(-1, Math.min(1, (event.clientX - rect.left) / rect.width * 2 - 1))
  }
  return <div className="fan-camera" ref={camera}>
    <div className="ticket-fan" aria-hidden="true">
      {workspaces.map(({ slug }, i) => {
        const rank = (i - selected + workspaces.length) % workspaces.length
        const frame = i * 10
        const style = {
          '--rank': rank, zIndex: workspaces.length - rank,
          '--frame-x': `${frame%8 * 100/7}%`, '--frame-y': `${Math.floor(frame/8) * 100/7}%`,
        } as CSSProperties
        return <div key={slug} className="fan-leaf" data-front={rank === 0} style={style}>
          <svg className="fan-dieline" viewBox="0 0 780 1210" fill="none">
            <path pathLength="1" d="M390 1110V1006H27A26 26 0 0 0 1 980V15Q1 1 15 1H765Q779 1 779 15V980A26 26 0 0 0 779 1032V1208H1V1032A26 26 0 0 0 27 1006H754" />
            <circle cx="390" cy="1110" r="16" />
          </svg>
          <div className="fan-impression">
            <img className="fan-stock" src={`${import.meta.env.BASE_URL}press/${slug}-ticket.webp`} alt="" width="780" height="1210" draggable={false} />
            <span className="fan-engraving" />
            {rank === 0 && <img className="fan-exposure" src={foothill} alt="" />}
          </div>
        </div>
      })}
      <div className="fan-eyelet" />
    </div>
    <button className="fan-handle" type="button" aria-label={`Turn workspace ticket. Current ticket is ${workspaces[selected].title}.`}
      onPointerMove={follow} onPointerLeave={() => { pointer.current = 0 }}
      onPointerDown={event => {
        suppressClick.current = false
        drag.current = event.clientX
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerUp={event => {
        const delta = drag.current === null ? 0 : event.clientX - drag.current
        drag.current = null
        if (Math.abs(delta) > 26) { turn(delta < 0 ? 1 : -1); suppressClick.current = true }
      }}
      onPointerCancel={() => { drag.current = null }}
      onClick={() => { if (!suppressClick.current) turn(1); suppressClick.current = false }}
      onKeyDown={event => {
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
          event.preventDefault()
          turn(event.key === 'ArrowLeft' ? -1 : 1)
        }
      }}>
      <span aria-hidden="true">↻</span>
    </button>
  </div>
}
