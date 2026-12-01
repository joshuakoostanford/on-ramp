import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import foothill from '../../assets/photos/foothill-group-print.webp'

const press = `${import.meta.env.BASE_URL}press/`

export function TransferObject() {
  const stage = useRef<HTMLDivElement>(null)
  const [lifted, setLifted] = useState(false)
  const drag = useRef<number | null>(null)
  const suppress = useRef(false)
  function orbit(e: PointerEvent<HTMLButtonElement>) {
    const bounds = e.currentTarget.getBoundingClientRect()
    const x = Math.max(-1,Math.min(1,2*(e.clientX-bounds.left)/bounds.width-1))
    const y = Math.max(-1,Math.min(1,2*(e.clientY-bounds.top)/bounds.height-1))
    stage.current?.style.setProperty('--px',x.toFixed(3))
    stage.current?.style.setProperty('--py',y.toFixed(3))
  }
  return <div className="press-camera" ref={stage} data-lifted={lifted}>
    <div className="die-orbit" aria-hidden="true">
      <div className="die-stock"><img src={`${press}impression.webp`} alt="" draggable={false}/></div>
      <div className="die-matrix">
        <img className="die-edge" src={`${press}matrix.webp`} alt="" draggable={false}/>
        <img className="die-face" src={`${press}matrix.webp`} alt="" draggable={false}/>
        <div className="die-glint"/>
      </div>
    </div>
    <div className="press-exposure" aria-hidden="true"><img src={foothill} alt=""/></div>
    <button className="die-grip" type="button" title="Lift the die" aria-label="Lift the die to inspect its paper impression" aria-pressed={lifted}
      onPointerMove={orbit}
      onPointerLeave={()=>{stage.current?.style.setProperty('--px','0');stage.current?.style.setProperty('--py','0')}}
      onPointerDown={e=>{drag.current=e.clientX;suppress.current=false;e.currentTarget.setPointerCapture(e.pointerId)}}
      onPointerUp={e=>{if(drag.current!==null && Math.abs(e.clientX-drag.current)>24){setLifted(!lifted);suppress.current=true}drag.current=null}}
      onPointerCancel={()=>{drag.current=null}}
      onClick={()=>{if(!suppress.current)setLifted(!lifted);suppress.current=false}}/>
  </div>
}
