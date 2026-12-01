import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import foothill from '../../assets/photos/foothill-group-print.webp'

const press = `${import.meta.env.BASE_URL}press/`

export function TransferObject() {
  const stage = useRef<HTMLDivElement>(null)
  const [lifted, setLifted] = useState(false)
  const drag = useRef<number | null>(null)
  const suppress = useRef(false)
  function inspect(x: number, y: number) {
    const style = stage.current?.style
    style?.setProperty('--u', Math.max(.13, Math.min(.87, x)).toFixed(4))
    style?.setProperty('--v', Math.max(.28, Math.min(.72, y)).toFixed(4))
  }
  function orbit(e: PointerEvent<HTMLButtonElement>) {
    const x = e.nativeEvent.offsetX / e.currentTarget.clientWidth
    const y = e.nativeEvent.offsetY / e.currentTarget.clientHeight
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
        <button className="die-grip" type="button" title="Lift the die" aria-label="Lift the die to inspect its paper impression" aria-pressed={lifted}
          aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown" onPointerMove={orbit}
          onPointerLeave={()=>{stage.current?.style.setProperty('--px','0');stage.current?.style.setProperty('--py','0')}}
          onKeyDown={e=>{
            const step=({ArrowLeft:[-.045,0],ArrowRight:[.045,0],ArrowUp:[0,-.06],ArrowDown:[0,.06]})[e.key]
            if(!step)return
            e.preventDefault()
            const style=stage.current?.style
            inspect(Number(style?.getPropertyValue('--u')||.5)+step[0],Number(style?.getPropertyValue('--v')||.5)+step[1])
          }}
          onPointerDown={e=>{drag.current=e.clientX;suppress.current=false;e.currentTarget.setPointerCapture(e.pointerId)}}
          onPointerUp={e=>{if(drag.current!==null && Math.abs(e.clientX-drag.current)>24){setLifted(value=>!value);suppress.current=true}drag.current=null}}
          onPointerCancel={()=>{drag.current=null}}
          onClick={()=>{if(!suppress.current)setLifted(value=>!value);suppress.current=false}}/>
      </div>
    </div>
    {foothill && <div className="press-exposure" aria-hidden="true"><img src={foothill} alt=""/></div>}
  </div>
}
