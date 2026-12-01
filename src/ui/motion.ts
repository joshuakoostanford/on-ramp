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

// A light keeps travelling along the longest lines of a diagram after it has drawn in.
const NS = 'http://www.w3.org/2000/svg'
function pulse(svg: SVGSVGElement) {
  svg.querySelectorAll('.flow-pulse').forEach(el => el.remove())
  const lines: [SVGGeometryElement, number][] = []
  svg.querySelectorAll<SVGGeometryElement>('path,line,polyline').forEach(el => {
    if (el.closest('defs,mask,clipPath,pattern,marker')) return
    const cs = getComputedStyle(el)
    if (cs.display === 'none' || cs.stroke === 'none' || (cs.fill !== 'none' && el.tagName !== 'line') || Number(cs.opacity) < .3 || parseFloat(cs.strokeWidth) < 1.5) return
    let length = 0
    try { length = el.getTotalLength() } catch { /* Not rendered. */ }
    if (length >= 90) lines.push([el, length])
  })
  lines.sort((a, b) => b[1] - a[1]).slice(0, 6).forEach(([el, length], i) => {
    const copy = el.cloneNode(false) as SVGGeometryElement
    copy.removeAttribute('id')
    copy.setAttribute('class', 'flow-pulse')
    copy.setAttribute('aria-hidden', 'true')
    const head = Math.max(16, length * .07)
    copy.style.strokeDasharray = `${head} ${length}`
    el.after(copy)
    copy.animate({ strokeDashoffset: [head, -length] }, { duration: Math.max(2200, Math.min(5200, length * 7)), delay: 900 + i * 380, iterations: Infinity, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'backwards' })
  })
}

// Figures count up from zero the first time they are seen.
function count(el: HTMLElement) {
  const node = el.firstChild as Text, text = node.nodeValue ?? ''
  const match = /^(\D*?)([\d,]+)(\.\d+)?(\D*)$/.exec(text)
  if (!match) return
  const end = Number((match[2] + (match[3] ?? '')).replaceAll(',', '')), places = match[3] ? match[3].length - 1 : 0
  if (!end) return
  const start = performance.now(), grouped = match[2].includes(',')
  let last = text
  const tick = (now: number) => {
    if (!node.isConnected || node.nodeValue !== last) return
    const p = Math.min(1, (now - start) / 1100), v = end * (1 - Math.pow(1 - p, 4))
    last = p === 1 ? text : match[1] + (grouped ? v.toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places }) : v.toFixed(places)) + match[4]
    node.nodeValue = last
    if (p < 1) requestAnimationFrame(tick)
  }
  node.nodeValue = last = match[1] + (0).toFixed(places) + match[4]
  requestAnimationFrame(tick)
}

const tilts = '.handoff-box,.obs-fork,.finance-signal,.finance-ledger,.mc-signal-box'
const surfaces = 'main :is(.campus-panel,.mc-bank,.mc-register,.mc-archive-search,.mc-dossier,.mc-audit,.obs-theory,.obs-evidence,.sim-world,.print-ticket,.studio-fold,.outcome-chart,' + tilts + ')'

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
      if (!reduce.matches && width >= 140 && height >= 60) { const svg = entry.target as SVGSVGElement; pulse(svg); watch.observe(svg, { childList: true, subtree: true, attributes: true, attributeFilter: ['d', 'x1', 'x2', 'y1', 'y2', 'points', 'class'] }) }
    }
  }, { threshold: .12 })
  const stale = new Set<SVGSVGElement>()
  const watch = new MutationObserver(records => {
    for (const { target, type, addedNodes, removedNodes } of records) {
      if (type === 'childList' && [...addedNodes, ...removedNodes].every(node => node instanceof Element && node.classList.contains('flow-pulse'))) continue
      if (target instanceof Element && target.classList.contains('flow-pulse')) continue
      const svg = target instanceof SVGSVGElement ? target : (target as Element).closest('svg')
      if (svg) stale.add(svg)
    }
    if (stale.size) requestAnimationFrame(() => { const all = [...stale]; stale.clear(); all.forEach(svg => { if (svg.isConnected) pulse(svg); watch.takeRecords() }) })
  })
  const figures = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue
      figures.unobserve(target)
      count(target as HTMLElement)
    }
  }, { threshold: .6 })
  let queued = 0, order = 0
  const rise = new IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue
      rise.unobserve(target)
      const el = target as HTMLElement
      el.dataset.rise = 'in'
      setTimeout(() => { el.dataset.rise = 'done'; el.style.removeProperty('--rise-delay') }, 1500)
    }
  }, { rootMargin: '0px 0px -6% 0px' })
  if (!reduce.matches) {
    document.documentElement.classList.add('motion')
    // Light follows the pointer across a surface; the main instrument on each page tilts toward it.
    let lit: HTMLElement | null = null, frame = 0
    addEventListener('pointermove', event => {
      if (event.pointerType === 'touch' || frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const el = (event.target as Element | null)?.closest?.<HTMLElement>(surfaces) ?? null
        if (lit && lit !== el) for (const name of ['--mx', '--my', '--rx', '--ry']) lit.style.removeProperty(name)
        lit = el
        if (!el) return
        const box = el.getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top
        el.style.setProperty('--mx', x + 'px')
        el.style.setProperty('--my', y + 'px')
        if (el.matches(tilts)) {
          el.dataset.tilt = ''
          el.style.setProperty('--ry', ((x / box.width - .5) * 2.4).toFixed(2) + 'deg')
          el.style.setProperty('--rx', ((.5 - y / box.height) * 2.4).toFixed(2) + 'deg')
        }
      })
    }, { passive: true })
  }
  const scan = () => {
    queued = 0
    document.querySelectorAll<SVGSVGElement>('main svg').forEach(svg => {
      if (seen.has(svg)) return
      seen.add(svg)
      if (!svg.dataset.motion && !svg.closest('.press-camera,.sample-jacket,.cover-stage,button,a,summary')) io.observe(svg)
    })
    if (!reduce.matches) document.querySelectorAll<HTMLElement>('main :is(dd,strong,b,span,td,output,p)').forEach(el => {
      if (seen.has(el)) return
      seen.add(el)
      if (el.childNodes.length !== 1 || el.firstChild?.nodeType !== 3 || !/^\D{0,2}[\d,]+(\.\d+)?\D{0,2}$/.test(el.firstChild.nodeValue ?? '')) return
      if (el.closest('.outcome,.sim-frame,.flap-board,button,a,select,svg,.validation-steps,.onboard,.cover-stage,.press-camera') || parseFloat(getComputedStyle(el).fontSize) < 22) return
      figures.observe(el)
    })
    if (!reduce.matches) document.querySelectorAll<HTMLElement>(surfaces).forEach(el => {
      if (seen.has(el) || el.closest('.director')) return
      seen.add(el)
      // Surfaces already on screen at load rise in order; later ones rise as they scroll in.
      el.dataset.rise = ''
      el.style.setProperty('--rise-delay', Math.min(order++ * 55, 440) + 'ms')
      rise.observe(el)
    })
    order = 0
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
