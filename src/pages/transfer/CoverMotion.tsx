import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'

const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches

// Eases the pointer into --cx/--cy (-1..1) for parallax, moves the cursor ring and pulls the main action toward the pointer.
export function useCoverPointer(cover: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = cover.current
    if (!el || still() || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const ring = el.querySelector<HTMLElement>('.cover-cursor')
    const action = el.querySelector<HTMLElement>('.press-enter')
    let frame = 0, tx = 0, ty = 0, x = 0, y = 0, rx = 0, ry = 0, px = 0, py = 0
    const step = () => {
      frame = 0
      x += (tx - x) * .09; y += (ty - y) * .09
      rx += (px - rx) * .22; ry += (py - ry) * .22
      el.style.setProperty('--cx', x.toFixed(4))
      el.style.setProperty('--cy', y.toFixed(4))
      if (ring) ring.style.transform = `translate3d(${rx.toFixed(1)}px,${ry.toFixed(1)}px,0)`
      if (Math.abs(tx - x) + Math.abs(ty - y) > .002 || Math.abs(px - rx) + Math.abs(py - ry) > .3) frame = requestAnimationFrame(step)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const box = el.getBoundingClientRect()
      px = e.clientX - box.left; py = e.clientY - box.top
      tx = px / box.width * 2 - 1; ty = py / box.height * 2 - 1
      if (ring) {
        if (!ring.dataset.on) { rx = px; ry = py }
        ring.dataset.on = 'true'
        ring.dataset.over = String(!!(e.target as Element).closest?.('a,button'))
      }
      if (action) {
        const a = action.getBoundingClientRect()
        const dx = e.clientX - (a.left + a.width / 2), dy = e.clientY - (a.top + a.height / 2)
        const near = Math.abs(dx) < a.width / 2 + 70 && Math.abs(dy) < a.height / 2 + 70
        action.style.setProperty('--tx', near ? (Math.max(-1, Math.min(1, dx / a.width)) * 9).toFixed(1) + 'px' : '0px')
        action.style.setProperty('--ty', near ? (Math.max(-1, Math.min(1, dy / a.height)) * 6).toFixed(1) + 'px' : '0px')
      }
      if (!frame) frame = requestAnimationFrame(step)
    }
    const leave = () => {
      tx = ty = 0
      if (ring) delete ring.dataset.on
      action?.style.setProperty('--tx', '0px'); action?.style.setProperty('--ty', '0px')
      if (!frame) frame = requestAnimationFrame(step)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => { cancelAnimationFrame(frame); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave) }
  }, [cover])
}

// A slow field of metal dust in three depths. It drifts at rest, shifts with the pointer and rushes past as the page scrolls.
export function CoverDust() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    const host = canvas?.parentElement
    const section = host?.parentElement
    const ctx = canvas?.getContext('2d')
    if (!canvas || !host || !section || !ctx || still()) return
    let seed = 20261
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const motes = Array.from({ length: 84 }, () => ({ x: random() * 2 - 1, y: random() * 2 - 1, z: .25 + random() * .75, r: .5 + random() * 1.3, p: random() * 6.283 }))
    let frame = 0, visible = true, w = 0, h = 0, last = 0, t = 0
    const size = () => {
      const scale = Math.min(2, devicePixelRatio || 1)
      w = host.clientWidth; h = host.clientHeight
      canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
    }
    const paint = (now: number) => {
      frame = 0
      if (!visible || document.hidden) return
      t += Math.min(48, now - (last || now)) / 1000; last = now
      const style = getComputedStyle(host)
      const cx = Number(style.getPropertyValue('--cx')) || 0, cy = Number(style.getPropertyValue('--cy')) || 0
      const travel = Number(section.style.getPropertyValue('--travel')) || 0
      ctx.clearRect(0, 0, w, h)
      for (const m of motes) {
        const depth = m.z
        const push = 1 + travel * depth * 1.9
        const x = w / 2 + (m.x + Math.sin(t * .11 + m.p) * .03) * w * .62 * push - cx * depth * 26
        const y = h / 2 + (((m.y - t * .012 * depth + 1) % 2 + 2) % 2 - 1) * h * .62 * push - cy * depth * 18
        if (x < -4 || x > w + 4 || y < -4 || y > h + 4) continue
        ctx.globalAlpha = (.16 + .5 * depth) * (.55 + .45 * Math.sin(t * .7 + m.p * 3)) * (1 - travel * .55)
        ctx.fillStyle = depth > .8 ? '#eaf4fb' : '#9fb9c9'
        ctx.beginPath(); ctx.arc(x, y, m.r * depth * push, 0, 6.283); ctx.fill()
      }
      frame = requestAnimationFrame(paint)
    }
    const wake = () => { last = 0; if (!frame) frame = requestAnimationFrame(paint) }
    const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake() })
    const sized = new ResizeObserver(() => { size(); wake() })
    size(); seen.observe(canvas); sized.observe(host)
    document.addEventListener('visibilitychange', wake)
    wake()
    return () => { cancelAnimationFrame(frame); seen.disconnect(); sized.disconnect(); document.removeEventListener('visibilitychange', wake) }
  }, [])
  return <canvas ref={ref} className="cover-dust" aria-hidden="true"/>
}
