import { useLayoutEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'
import type { CSSProperties } from 'react'

export function FlapBoard({ text, className = '' }: { text: string; className?: string }) {
  const reduced = useReducedMotion()
  const upper = text.toUpperCase()
  const previous = useRef(upper)
  const from = previous.current
  useLayoutEffect(() => { previous.current = upper }, [upper])
  let offset = 0
  return <span className={`flap-board ${className}`}>
    <span className="sr-only">{text}</span>
    <span className="flap-words" aria-hidden="true">
      {upper.split(' ').map((word, wordIndex) => {
        const start = offset
        offset += word.length + 1
        return <span className="flap-word" key={wordIndex}>{[...word].map((character, index) => {
          const position = start + index
          const stale = from[position]
          const changed = !reduced && stale !== character
          return <span key={`${position}-${character}`} className={`flap-cell ${changed ? 'flap-changing' : ''}`}
            style={{ '--flap-delay': `${Math.min(position * 24, 420)}ms` } as CSSProperties}>
            {changed && <><span className="flap-old">{stale?.trim() || '·'}</span><span className="flap-roll">{'–·/+'[position % 4]}</span></>}
            <span className="flap-glyph">{character}</span>
          </span>
        })}</span>
      })}
    </span>
  </span>
}
