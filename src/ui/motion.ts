import { useEffect, useRef, useState } from 'react'

// Draws every chart and diagram the first time it scrolls into view.
const ease = 'cubic-bezier(.2,.8,.2,1)'

function draw(svg: SVGSVGElement) {
  let n = 0
  svg.querySelectorAll<SVGGraphicsElement>('path,line,polyline,polygon,circle,ellipse,rect,text').forEach(el => {
    if (el.closest('defs,mask,clipPath,pattern,marker')) return
    const cs = getComputedStyle(el)
    if (cs.display === 'none' || cs.animationName !== 'none') return
    const delay = Math.min(n++ * 24, 720)
    const tag = el.tagName.toLowerCase()
    const line = (tag === 'line' || ((tag === 'path' || tag === 'polyline') && cs.fill === 'none'))
      && cs.stroke !== 'none' && cs.strokeDasharray === 'none'
    if (line) {
      let length = 0
      try { length = (el as unknown as SVGGeometryElement).getTotalLength() } catch { /* Not rendered. */ }
      if (length > 0) {
        const dash = `${length} ${length}`
        el.animate([{ strokeDasharray: dash, strokeDashoffset: length }, { strokeDasharray: dash, strokeDashoffset: 0 }],
          { duration: Math.min(1500, 520 + length * 1.1), delay, easing: ease, fill: 'backwards' })
        return
      }
    }
    el.animate({ opacity: [0, Number(cs.opacity)] }, { duration: 480, delay: delay + 140, easing: 'ease-out', fill: 'backwards' })
  })
}

export function installMotion() {
  if (typeof IntersectionObserver === 'undefined' || typeof MutationObserver === 'undefined') return
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const seen = new WeakSet<Element>()
  const io = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      io.unobserve(entry.target)
      const { width, height } = entry.boundingClientRect
      if (!reduce.matches && width >= 140 && height >= 60) draw(entry.target as SVGSVGElement)
    }
  }, { threshold: .12 })
  let queued = 0
  const scan = () => {
    queued = 0
    document.querySelectorAll<SVGSVGElement>('main svg').forEach(svg => {
      if (seen.has(svg)) return
      seen.add(svg)
      if (!svg.dataset.motion && !svg.closest('.press-camera,.sample-jacket,.cover-stage,button,a,summary')) io.observe(svg)
    })
  }
  // Glass surfaces carry a highlight that follows the pointer.
  document.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return
    const glass = event.target.closest<HTMLElement>('.studio-bar,.lens-switch')
    if (!glass) return
    const box = glass.getBoundingClientRect()
    glass.style.setProperty('--gx', `${Math.round(event.clientX - box.left)}px`)
    glass.style.setProperty('--gy', `${Math.round(event.clientY - box.top)}px`)
  }, { passive: true })
  new MutationObserver(() => { if (!queued) queued = requestAnimationFrame(scan) }).observe(document.body, { childList: true, subtree: true })
  scan()
}

// True once the element has scrolled into view, so a chart can run its own entrance.
export function useSeen<T extends Element>() {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return }
    const io = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold: .2 })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return [ref, seen] as const
}
