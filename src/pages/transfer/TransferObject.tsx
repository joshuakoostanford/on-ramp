import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import foothill from '../../assets/photos/foothill-group-print.webp'

const press = `${import.meta.env.BASE_URL}press/`

export function TransferObject({exposeWorkshop = false}: {exposeWorkshop?: boolean}) {
  const stage = useRef<HTMLDivElement>(null)
  const [lifted, setLifted] = useState(false)
  const drag = useRef<{x: number; y: number} | null>(null)
  const suppress = useRef(false)
  function inspect(x: number, y: number) {
    const style = stage.current?.style
    style?.setProperty('--u', Math.max(.13, Math.min(.87, x)).toFixed(4))
    style?.setProperty('--v', Math.max(.28, Math.min(.72, y)).toFixed(4))
  }
  function orbit(e: PointerEvent<HTMLButtonElement>) {
    const clamp = (n: number) => Math.max(0, Math.min(1, n))
    const x = clamp(e.nativeEvent.offsetX / e.currentTarget.clientWidth)
    const y = clamp(e.nativeEvent.offsetY / e.currentTarget.clientHeight)
    if (drag.current && Math.hypot(e.clientX - drag.current.x, e.clientY - drag.current.y) > 8) suppress.current = true
    inspect(x, y)
    stage.current?.style.setProperty('--px',(2*x-1).toFixed(3))
    stage.current?.style.setProperty('--py',(2*y-1).toFixed(3))
  }
  return <div className="press-camera" ref={stage} data-lifted={lifted}>
    <div className="die-orbit">
      <div className="die-stock"><img src={`${press}impression.webp`} alt="" draggable={false}/></div>
      <div className="die-matrix">
        <img className="die-edge" src={`${press}matrix.webp`} alt="" draggable={false}/>
        <img className="die-face" src={`${press}matrix.webp`} alt="" draggable={false}/>
        <div className="die-glint" aria-hidden="true"/>
        <span className="die-loupe" aria-hidden="true"><span className="loupe-optic"><img src={`${press}matrix.webp`} alt="" draggable={false}/></span></span>
        <button className="die-grip" type="button" title="Move to magnify · Click to lift" aria-label="Inspect the engraved transfer. Use arrow keys to magnify, or press to lift the die." aria-pressed={lifted}
          aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown" onPointerMove={orbit}
          onPointerLeave={()=>{stage.current?.style.setProperty('--px','0');stage.current?.style.setProperty('--py','0')}}
          onKeyDown={e=>{
            const step=({ArrowLeft:[-.045,0],ArrowRight:[.045,0],ArrowUp:[0,-.06],ArrowDown:[0,.06]})[e.key]
            if(!step)return
            e.preventDefault()
            const style=stage.current?.style
            inspect(Number(style?.getPropertyValue('--u')||.5)+step[0],Number(style?.getPropertyValue('--v')||.5)+step[1])
          }}
          onPointerDown={e=>{drag.current={x:e.clientX,y:e.clientY};suppress.current=false;orbit(e);e.currentTarget.setPointerCapture(e.pointerId)}}
          onPointerUp={()=>{drag.current=null}}
          onPointerCancel={()=>{drag.current=null}}
          onClick={e=>{if(!suppress.current || e.detail===0)setLifted(value=>!value);suppress.current=false}}/>
      </div>
    </div>
    {exposeWorkshop && foothill && <div className="press-exposure" aria-hidden="true"><img src={foothill} alt=""/></div>}
  </div>
}
