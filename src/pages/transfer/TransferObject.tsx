import { useEffect, useRef } from 'react'
import * as T from 'three'
type PlateWindow=Window & {__transferPlates?:string[]}
let filePlates:Promise<string[]>|undefined
function plateSources(){
  const web=['recto','verso'].map(name=>`${import.meta.env.BASE_URL}press/${name}.webp`)
  if(location.protocol!=='file:')return Promise.resolve(web)
  return filePlates??=new Promise<string[]>((resolve,reject)=>{
    const script=document.createElement('script')
    script.src=`${import.meta.env.BASE_URL}press/offline-plates.js`
    script.onload=()=>{const plates=(window as PlateWindow).__transferPlates;plates?resolve(plates):reject();script.remove()}
    script.onerror=()=>{reject();script.remove()};document.head.appendChild(script)
  })
}

// A curled strip of continuous-feed ticket stock. The sprocket holes are cut through
// the mesh, so light, the reverse printing and the other end of the strip show through.
function stock() {
  const along = 576, across = 42
  const xyz: number[] = [], uv: number[] = [], ix: number[] = []
  for (let i = 0; i <= along; i++) {
    const u = i / along, a = -.48 + 2 * Math.PI * u * 1.03
    const twist = -.82 + 2*Math.PI*u*.79 + .22*Math.sin(2*a)
    const radial = new T.Vector3(Math.cos(a), Math.sin(a), 0)
    const lateral = radial.multiplyScalar(Math.cos(twist)).add(new T.Vector3(0,0,Math.sin(twist)))
    const c = new T.Vector3(2.22*Math.cos(a) + .45*(u-.5), 1.24*Math.sin(a)+.30*Math.cos(a), .58*Math.sin(2*a+.2) + 1.03*(u-.5))
    for (let j = 0; j <= across; j++) {
      const v=j/across
      const p = c.clone().addScaledVector(lateral,(v-.5)*1.27)
      p.z += .035*Math.sin(v*Math.PI)*Math.cos(a)
      xyz.push(p.x,p.y,p.z); uv.push(u,v)
    }
  }
  for(let i=0;i<along;i++) for(let j=0;j<across;j++) {
    if ((j>=2&&j<=3 || j>=38&&j<=39) && i%8>=2&&i%8<=4) continue
    const k=i*(across+1)+j, n=k+across+1
    ix.push(k,n,n+1,k,n+1,k+1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(ix); g.computeVertexNormals()
  return g
}

export function TransferObject({ progress, reduced }: { progress: React.MutableRefObject<number>; reduced:boolean }) {
  const host=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const el=host.current!
    if(reduced) return
    let renderer:T.WebGLRenderer
    try { renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'}) } catch { return }
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.6)); renderer.setClearColor(0,0)
    renderer.outputColorSpace=T.SRGBColorSpace
    el.appendChild(renderer.domElement)
    const scene=new T.Scene(), camera=new T.PerspectiveCamera(31,1,.1,80)
    camera.position.set(0,0,7.65)
    const group=new T.Group()
    scene.add(group)
    const light=new T.DirectionalLight(0xfff8e1,2.9); light.position.set(-4,5,4); scene.add(light)
    const rim=new T.DirectionalLight(0xe0f1f3,1.65);rim.position.set(3,2,-4);scene.add(rim)
    scene.add(new T.HemisphereLight(0xe1ebef,0x49533b,1.55))
    const geo=stock(), textures:T.Texture[]=[], mats:T.MeshStandardMaterial[]=[]
    let dead=false, loaded=0
    void plateSources().then(sources=>{if(dead)return
    for(const [i,url] of sources.entries()){
      const tex=new T.TextureLoader().load(url,()=>{ if(!dead && ++loaded===2){
        el.dataset.ready='true';el.tabIndex=0
        el.setAttribute('aria-label','The Transfer. Drag to turn the printed strip, or use the left and right arrow keys.')
      } })
      tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy()); textures.push(tex)
      // Reverse printing must read right-way-round from the back of the sheet.
      if(i){tex.repeat.x=-1;tex.offset.x=1}
      const mat=new T.MeshStandardMaterial({map:tex,roughness:.86,metalness:0,side:i?T.BackSide:T.FrontSide})
      mats.push(mat); group.add(new T.Mesh(geo,mat))
    }}).catch(()=>{})
    function resize(){const {width,height}=el.getBoundingClientRect();renderer.setSize(width,height); camera.aspect=width/Math.max(1,height);camera.updateProjectionMatrix()}
    const obs=new ResizeObserver(resize);obs.observe(el);resize()
    let drag=0, yaw=0, grab:number|null=null, startX=0, originYaw=0, t=0, prevFrame=0
    const down=(e:PointerEvent)=>{if(e.button!==0||grab!==null)return;grab=e.pointerId;startX=e.clientX;originYaw=drag;el.setPointerCapture(grab);el.dataset.held='true'}
    const move=(e:PointerEvent)=>{if(grab===e.pointerId)drag=originYaw+(e.clientX-startX)*.007}
    const up=()=>{grab=null;delete el.dataset.held}
    const key=(e:KeyboardEvent)=>{if(!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;e.preventDefault();drag=e.key==='Home'?0:drag+(e.key==='ArrowLeft'?-.3:.3)}
    el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('lostpointercapture',up);el.addEventListener('pointerup',up);el.addEventListener('keydown',key)
    let frame=0,visible=true
    const vis=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting});vis.observe(el)
    function animate(now:number){
      frame=requestAnimationFrame(animate)
      if(!visible || document.hidden || now-prevFrame<32)return
      const p=progress.current
      t+=Math.min(48,now-prevFrame)/1000;prevFrame=now
      yaw += (drag-yaw)*.15
      group.rotation.set(-.32+.36*p+.035*Math.sin(t*.32), -.28+yaw+1.2*p+.07*Math.sin(t*.22), .27-.52*p)
      group.scale.setScalar(1+.48*p)
      renderer.render(scene,camera)
    }
    frame=requestAnimationFrame(animate)
    return ()=>{dead=true;cancelAnimationFrame(frame);obs.disconnect();vis.disconnect();el.removeEventListener('keydown',key);el.removeEventListener('pointerdown',down);el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);el.removeEventListener('lostpointercapture',up);renderer.dispose();renderer.forceContextLoss();geo.dispose();mats.forEach(x=>x.dispose());textures.forEach(x=>x.dispose());renderer.domElement.remove();delete el.dataset.ready;el.tabIndex=-1;el.setAttribute('aria-label','The Transfer. A loop of perforated paper printed on both sides.')}
  },[progress,reduced])
  return <div className="press-object" ref={host} tabIndex={-1} role="group" aria-label="The Transfer. A loop of perforated paper printed on both sides."><img className="press-still" alt="" src={`${import.meta.env.BASE_URL}press/transfer.webp`}/></div>
}
