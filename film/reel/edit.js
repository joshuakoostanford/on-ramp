import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'


const clamp = x => Math.max(0, Math.min(1,x))
const smooth = x => (x=clamp(x), x*x*(3-2*x))
const lerp = (a,b,t) => a+(b-a)*t
const V = (...a) => new T.Vector3(...a)
const renderer = new T.WebGLRenderer({canvas:document.querySelector('#optics'),antialias:true,preserveDrawingBuffer:true})
const renderWidth=Number(new URLSearchParams(location.search).get('opticsWidth'))||1920
renderer.setSize(renderWidth,renderWidth*9/16,false)
renderer.setClearColor(0x0c1010)
renderer.outputColorSpace=T.SRGBColorSpace
const scene=new T.Scene(), camera=new T.PerspectiveCamera(34,16/9,.02,150)
const clock=new T.Group(), loop=new T.Group(), studio=new T.Group()
scene.add(clock,loop,studio)
const stockPlane = new T.PlaneGeometry(1,1)
function surface(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h
  draw(c.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
}
function metal(color,roughness=.36,metalness=.65,map=null){
  return new T.MeshStandardMaterial({color,roughness,metalness,map})
}
function box(parent,w,h,d,x,y,z,mat,r=.045){
  const m=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,Math.min(r,d*.45)),mat)
  m.position.set(x,y,z);parent.add(m);return m
}
function plate(parent,map,w,h,x,y,z,unlit=true){
  const mat=unlit?new T.MeshBasicMaterial({map}):metal(0xffffff,.65,.04,map)
  const m=new T.Mesh(stockPlane,mat);m.scale.set(w,h,1);m.position.set(x,y,z);parent.add(m);return m
}
function scatter(seed){return ()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296)}
const env=surface(1024,512,(c,w,h)=>{
  c.fillStyle='#222829';c.fillRect(0,0,w,h)
  // Long reflected studio strips give the case its brushed edges.
  for(const [x,y,bw,bh,col] of [[90,82,235,122,'#e8f1f4'],[490,150,60,245,'#b4c8c2'],[710,180,66,48,'#ffe4a0'],[904,96,90,80,'#f5efe2']]){
    c.shadowBlur=30;c.shadowColor=col;c.fillStyle=col;c.fillRect(x,y,bw,bh)
  }
})
env.mapping=T.EquirectangularReflectionMapping
const pm=new T.PMREMGenerator(renderer)
scene.environment=pm.fromEquirectangular(env).texture;pm.dispose()
scene.add(new T.HemisphereLight(0xf7ffff,0x262b22,1.15))
const key=new T.DirectionalLight(0xfff3dd,2.1);key.position.set(-4,7,5);scene.add(key)
const rim=new T.DirectionalLight(0xc7e4de,1.6);rim.position.set(5,-1,2);scene.add(rim)
const texload=new T.TextureLoader()
async function load(name){
 const t=await texload.loadAsync('media/'+name)
 t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
}
const flaps=[]
function clockArt(){
 const body=metal(0x303738,.32,.86),black=metal(0x111515,.56,.56),screw=metal(0x919799,.22,.92)
 const destinations=surface(1920,675,(c,w,h)=>{
   const grad=c.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#222a28');grad.addColorStop(1,'#101716')
   c.fillStyle=grad;c.fillRect(0,0,w,h)
   c.font='500 48px Mono';c.fillStyle='#bdc1b7';c.fillText('STUDY GROUPS',90,110)
   c.textAlign='right';c.fillText('START TIME',w-90,110);c.textAlign='left'
   for(const [i,title,when] of [[0,'Library closing crew','7:15 PM'],[1,'After-shift algebra','8:30 PM']]){
     const y=160+i*194;c.fillStyle='#535c51';c.fillRect(90,y,w-180,2)
     c.fillStyle=i?'#ebecdf':'#aeb5ab';c.font='550 89px Grotesque';c.fillText(title,89,y+137)
     c.textAlign='right';c.fillStyle=i?'#e8eead':'#aeb5ab';c.font='600 89px Grotesque';c.fillText(when,w-90,y+137);c.textAlign='left'
   }
 })
 box(clock,6.88,2.54,.34,0,-2.53,-.007,body,.08)
 plate(clock,destinations,6.62,2.32,0,-2.53,.19,false)
 box(clock,6.88,2.52,.36,0,0,0,body,.12)
 box(clock,6.69,2.36,.11,0,0,.18,black,.09)
 const type=surface(1900,630,(c,w,h)=>{
  c.fillStyle='#212726';c.fillRect(0,0,w,h)
  let rng=scatter(87)
  for(let i=0;i<36000;i++){c.fillStyle='rgba(179,189,175,'+(rng()*.09)+')';c.fillRect(rng()*w,rng()*h,1+rng()*4,1)}
  c.font='500 39px Mono';c.fillStyle='#c4c8ba';c.fillText('MAYA   /   OFF SHIFT',73,77)
  c.fillStyle='#d9e97f';c.fillRect(74,96,172,4)
  c.font='500 29px Mono';c.fillStyle='#a9afa4';c.fillText('SHIFT ENDS',1269,72)
  c.fillStyle='#9ca69e';c.font='500 22px Mono';c.fillText('ON-RAMP     /     EXAMPLE SHIFT',76,590)
  for(let i=0;i<81;i++){c.fillStyle=i%10?'#676d62':'#b8c1ad';c.fillRect(890+i*11,570,1.6,i%10?9:18)}
 })
 plate(clock,type,6.55,2.20,0,0,.244,false)
 for(const x of [-3.22,3.22])for(const y of [-1.06,1.06]){
   const m=new T.Mesh(new T.CylinderGeometry(.044,.044,.014,24),screw);m.rotation.x=Math.PI/2;m.position.set(x,y,.26);clock.add(m)
   const slot=box(clock,.048,.009,.002,x,y,.268,black,.001);slot.rotation.z=x+y
 }
 const sequence=['1','0',':','5','9','PM']
 const end=['1','1',':','0','0','PM']
 for(let i=0;i<6;i++){
   const w=i===2?.36:(i===5?.84:.99),h=1.36
   const x=[-2.51,-1.45,-.735,-.018,1.043,2.2][i]
   box(clock,w+.07,h+.052,.04,x,.002,.265,metal(0x060808,.55,.1),.02)
   const cache=new Map()
   function glyph(ch){
     if(cache.has(ch))return cache.get(ch)
     const map=surface(470,640,(c,cw,chh)=>{
       let g=c.createLinearGradient(0,0,0,chh)
       for(const [k,v] of [[0,'#353a38'],[.48,'#202521'],[.5,'#161a18'],[.502,'#373d38'],[1,'#232723']])g.addColorStop(k,v)
       c.fillStyle=g;c.fillRect(0,0,cw,chh)
       c.textAlign='center';c.textBaseline='middle';c.font=(i===5?'700 205px':'600 600px')+' Grotesque'
       c.fillStyle=i===5?'#dce99a':'#ebede4';c.fillText(ch,cw/2,chh*.52,cw*.9)
       let rng=scatter(715+i)
       for(let k=0;k<4300;k++){c.fillStyle='rgba(94,99,91,'+(rng()*.10)+')';c.fillRect(rng()*cw,rng()*chh,2,1)}
     })
     const halves=[0,1].map(low=>{let t=map.clone();t.repeat.y=.498;t.offset.y=low?0:.502;t.needsUpdate=true;return t})
     cache.set(ch,halves);return halves
   }
   const top=plate(clock,null,w,h/2,x,h/4,.297,false),bottom=plate(clock,null,w,h/2,x,-h/4,.297,false)
   const hinge=new T.Group();hinge.position.set(x,0,.309);clock.add(hinge)
   const leaf=plate(hinge,null,w,h/2,0,h/4,0,false)
   for(const el of [top,bottom,leaf])el.material.side=T.DoubleSide
   flaps.push(t=>{
     const start=[0,.74,0,.51,.32,0][i],span=[0,.54,0,.81,1.09,0][i]
     const progress=span?clamp((t-start)/span):1
     const seq=span?(i===4?['9','6','7','8','9','0']:i===3?['5','6','7','0']:['0','1']):[end[i]]
     const f=progress*(seq.length-1),a=Math.floor(f),v=f-a
     const old=glyph(seq[a]),next=glyph(seq[Math.min(a+1,seq.length-1)])
     top.material.map=v>.001?next[0]:old[0];bottom.material.map=old[1]
     for(const m of [top,bottom,leaf]){if(!m.userData.ready){m.material.needsUpdate=true;m.userData.ready=true}}
     leaf.visible=v>.001
     if(v<.5){leaf.material.map=old[0];leaf.position.y=h/4;hinge.rotation.x=-Math.PI*v}
     else{leaf.material.map=next[1];leaf.position.y=-h/4;hinge.rotation.x=Math.PI*(1-v)}
   })
 }
}
// Register the engraved matrix and its paper impression. These are the two
// transparent plates used by the landing page at the reviewed product revision.
function pressDie(matrix,impression){
 const w=4.55,h=w*758/1656
 function face(map,z,tint=0xffffff){
   const mat=new T.MeshBasicMaterial({map,color:tint,alphaTest:.55,side:T.DoubleSide})
   const plane=new T.Mesh(stockPlane,mat);plane.scale.set(w,h,1);plane.position.z=z
   loop.add(plane);return plane
 }
 const print=face(impression,-.13),edge=face(matrix,.006,0x394851),front=face(matrix,.055)
 edge.position.y=-.023
 return t=>{
   const p=smooth((t-5.83)/1.80)
   front.position.set(-.10*p,.33*p,.055+.28*p)
   edge.position.set(front.position.x,front.position.y-.023,front.position.z-.042)
   print.position.set(.13*p,-.48*p,-.13-.16*p)
 }
}
let separate
function aim(x,y,z,cx,cy,cz,roll=0){
 camera.up.set(0,1,0);camera.position.set(x,y,z);camera.lookAt(cx,cy,cz);camera.rotateZ(roll)
}
// The lens tracks one physical set. Each camera key specifies position, target
// and roll. Close camera keys are deliberate accelerations between holds.
const keys=[
  [0,   [2.50,.68,2.48],   [.98,0,.2], .077],
  [1.72,[-.45,1.10,7.45], [0,-.16,.2],-.035],
  [2.62,[-.6,1.05,7.23],  [0,-.28,.2],-.025],
  [3.55,[-.85,-1.92,6.3], [0,-2.46,.2],-.032],
  [4.94,[-.72,-1.93,6.40],[.03,-2.48,.2],-.020],
  [6.05,[3.12,-.66,4.42], [4.62,-.55,-.16],.045],
  [7.36,[5.58,-.28,5.3],  [6.10,-.54,-.12],.012],
  [8.53,[7.07,-.42,3.75], [7.65,-.49,-.91],-.018],
  [9.65,[8.30,-.58,2.46], [8.30,-.58,-1.35],0],
  [10,  [8.30,-.58,2.46], [8.30,-.58,-1.35],0]
]
function opening(t){
 let i=1;while(i<keys.length-1&&t>keys[i][0])i++
 const [ta,pa,aa,ra]=keys[i-1],[tb,pb,ab,rb]=keys[i]
 const q=smooth((t-ta)/(tb-ta))
 const P=pa.map((v,k)=>lerp(v,pb[k],q)),A=aa.map((v,k)=>lerp(v,ab[k],q))
 aim(...P,...A,lerp(ra,rb,q))
 flaps.forEach(fn=>fn(t))
 clock.visible=t<7.5
 const release=smooth((t-7.25)/2.15)
 loop.position.set(5.99-2.6*release,-.45+.58*release,-.32)
 separate(t)
 loop.rotation.set(-.24+.18*release,-.49+.15*(t-5)+release*.80,.31+.04*Math.sin(t))
 loop.visible=t>4.76&&t<9.55
 renderer.render(scene,camera)
}
async function start(){
 await Promise.all([document.fonts.load('600 64px Grotesque'),document.fonts.load('500 40px Mono')])
 const [a,b,brief]=await Promise.all(['matrix.webp','impression.webp','brief.webp'].map(load))
 clockArt();separate=pressDie(a,b)
 const uiHeight=6.192*brief.image.height/brief.image.width
 plate(studio,brief,6.192,uiHeight,8.2,-.8,-1.35)
 box(studio,6.23,uiHeight+.04,.09,8.2,-.8,-1.41,metal(0x232e31,.42,.78),.035)
 window.drawReel=opening
 opening(0)
}
start().catch(e=>{console.error(e);window.filmError=String(e)})
