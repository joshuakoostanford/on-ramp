import { useEffect, useRef, useState } from 'react'

/** Follows an integer target at a constant pace so stepped playback reads as one movement. */
export function useGlide(target: number, msPerUnit = 420) {
  const [value, setValue] = useState(target)
  const at = useRef(target)
  useEffect(() => {
    if (typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion:reduce)').matches) { at.current = target; setValue(target); return }
    let frame = 0, last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(64, now - last), gap = target - at.current, far = Math.abs(gap)
      last = now
      const step = dt / msPerUnit * (1 + Math.max(0, far - 1) * 3)
      at.current = far <= step ? target : at.current + Math.sign(gap) * step
      setValue(at.current)
      if (at.current !== target) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, msPerUnit])
  return value
}
