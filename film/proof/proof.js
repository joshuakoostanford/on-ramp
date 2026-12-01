// Film-only motion proof. Every visual is a pure function of time so frames can be rendered offline in any order after a forward pass.
const DUR=10, HOLE=[981.8,103.6]
const $=s=>document.querySelector(s)
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), seg=(t,a,b)=>cl((t-a)/(b-a)), mix=(a,b,p)=>a+(b-a)*p
const io=p=>p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2, out=p=>1-Math.pow(1-p,3), out5=p=>1-Math.pow(1-p,5), inn=p=>p*p*p
const back=p=>{const c=1.9;return 1+(c+1)*Math.pow(p-1,3)+c*Math.pow(p-1,2)}
const rnd=n=>{let x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)}
// Cue times sit on a 120 bpm sixteenth grid so picture and sound share one clock.
const T={slam:.5,lift:.625,dive:1,type:1.25,roll:1.875,land:2.25,open:2.375,out:2.5,row:2.875,punch:3.25,title:3.875,whip:4.5,click:4.75,back:4.9375,fold:5.25,
 edges:[5.5,5.875,6.25,6.5,6.75,6.9375,7.125],settle:7.3125,press:7.5,rise:7.625,mark:7.75}
window.CUES=T
let HW=[1.2,1.1],idoc,iwin,state=0,ghost,seen=new Map(),S0=30,sheetOrigin=''

// Die: stacked plates give the engraved matrix a real edge under perspective.
const die=$('#die')
for(let i=0;i<9;i++){const im=new Image();im.src='m/matrix.webp';im.style.transform='translateZ('+i*3+'px)';im.style.filter=i<8?'brightness('+(.3+i*.03)+')':'none';die.append(im)}
const sheen=document.createElement('div');sheen.id='sheen';sheen.style.transform='translateZ(24.5px)';die.append(sheen)

const range=(node)=>{const r=idoc.createRange();r.selectNodeContents(node);return r.getBoundingClientRect()}
const mid=r=>[r.x+r.width/2,r.y+r.height/2]
const row=()=>[...idoc.querySelectorAll('.row')].find(r=>/Midnight/.test(r.textContent))
const targets={
 field(){const i=idoc.querySelector('input[name=shift]'),r=i.getBoundingClientRect();return [r.x+FIELD.dx,r.y+r.height/2+FIELD.dy]},
 board(){return [380,452]},
 stamp(){const a=range(row().querySelector('.stamp').firstChild),b=row().querySelector('.stamp').getBoundingClientRect();return [a.x+a.width/2+2,b.y+b.height/2+3]},
 title(){return mid(range(row().querySelector('h3')))},
 button(){return mid(row().querySelector('button').getBoundingClientRect())},
 wide(){const b=mid(row().getBoundingClientRect());return [550,b[1]-70]},
 card(){const r=row().getBoundingClientRect();return [222,r.y+r.height/2-40]}
}
let FIELD={dx:36,dy:0,font:13.333}
const keys=[[0,'field',30,io],[T.out,'field',30,io],[T.row+.02,'board',2.5,io],[T.punch,'board',2.62,x=>x],[T.punch+.2,'stamp',19,io],[T.title,'stamp',17.5,x=>x],
 [T.title+.2,'title',8.4,io],[T.whip,'title',7.9,x=>x],[T.whip+.2,'button',9.4,io],[T.click,'button',9,x=>x],[T.click+.07,'button',7.8,out],[T.back,'button',8.3,io],
 [T.back+.3,'wide',1.9,io],[T.fold,'wide',1.86,x=>x],[T.edges[0],'card',1.36,io],[99,'card',1.36,io]]
function cam(t){let i=0;while(i<keys.length-2&&t>=keys[i+1][0])i++
 const a=keys[i],b=keys[i+1],p=b[3](seg(t,a[0],b[0])),A=targets[a[1]](),B=targets[b[1]]()
 const s=Math.exp(mix(Math.log(a[2]),Math.log(b[2]),p))
 // Travel in screen space so a move that also zooms keeps a straight, readable path.
 const k=a[2]===b[2]?p:(s-a[2])/(b[2]-a[2])*b[2]/s
 return [mix(A[0],B[0],k),mix(A[1],B[1],k),s]}

function advance(t){
 if(state<1&&t>=T.land){state=1
  const r=[...idoc.querySelectorAll('.row')].find(r=>/Last-call/.test(r.textContent)),b=r.getBoundingClientRect()
  ghost=r.cloneNode(true);ghost.style.cssText='position:absolute;left:'+b.x+'px;top:'+(b.y+iwin.scrollY)+'px;width:'+b.width+'px;margin:0;list-style:none;box-sizing:border-box;z-index:5;background:#f4f5f0'
  const line=idoc.createElement('i');line.style.cssText='position:absolute;left:0;top:50%;height:2px;width:100%;background:#0f1a13;transform-origin:0 50%';ghost.append(line);ghost.line=line
  idoc.body.append(ghost)
  const i=idoc.querySelector('input[name=shift]');i.value='23:00';i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}
 if(state<2&&t>=T.click){state=2;row().querySelector('button').click()}
}
const fx=$('#fx').getContext('2d')
const bursts=[{t:T.slam,x:960,y:540,n:46,v:1500,g:900,c:['#e9e5d3','#cfd3d6','#8f979c'],r:7,life:.9},
 {t:T.click,x:960,y:540,n:54,v:1700,g:1400,c:['#d7f36b','#f4f5f0','#8db27a','#2e5b3c'],r:11,life:1.1},
 {t:T.press,x:960,y:540,n:70,v:2100,g:1100,c:['#e9e5d3','#d7f36b','#cfd3d6','#fead71','#cbdbe8'],r:9,life:1.3}]
const rings=[[T.slam,960,540,'#e9e5d3',900],[T.click,960,540,'#d7f36b',700],[T.press,960,540,'#e9e5d3',1300],[T.land,960,540,'#d7f36b',0]]
function particles(t){fx.clearRect(0,0,1920,1080)
 for(const [t0,x,y,c,R] of rings){const p=seg(t,t0,t0+.42);if(!R||p<=0||p>=1)continue
  fx.globalAlpha=(1-p)*.8;fx.strokeStyle=c;fx.lineWidth=mix(26,2,out(p));fx.beginPath();fx.arc(x,y,60+R*out5(p),0,7);fx.stroke()}
 bursts.forEach((b,bi)=>{const d=t-b.t;if(d<=0||d>b.life)return
  for(let i=0;i<b.n;i++){const a=rnd(bi*99+i)*6.283,v=b.v*(.25+.75*rnd(bi*77+i+.3)),drag=(1-Math.exp(-3.2*d))/3.2
   const x=b.x+Math.cos(a)*v*drag,y=b.y+Math.sin(a)*v*drag*.8+b.g*d*d*.5,r=b.r*(.5+rnd(i+bi*5+.7))
   fx.globalAlpha=cl((b.life-d)/.3);fx.fillStyle=b.c[i%b.c.length];fx.beginPath()
   fx.ellipse(x,y,r,r*Math.abs(Math.cos(d*9+i)),a+d*5,0,7);fx.fill()}})
 fx.globalAlpha=1}
const shakes=[[T.slam,26],[T.click,12],[T.press,34],[T.land,8]]
const glowColors=['#0e2a19','#fead71','#dbe987','#dcc6db','#cbdbe8','#f4ce80','#e3e0ca','#5d6a70']

function seek(t){advance(t)
 for(const a of idoc.getAnimations()){if(!seen.has(a)){seen.set(a,t);a.pause()}a.currentTime=Math.max(0,(t-seen.get(a))*1000)}
 // Camera shake decays inside six frames at 60 fps.
 let sx=0,sy=0;for(const [t0,amp] of shakes){const d=t-t0;if(d>=0&&d<.3){const k=amp*Math.exp(-d*16);sx+=k*Math.sin(d*95);sy+=k*Math.cos(d*81)}}
 $('#shk').style.transform='translate('+sx.toFixed(2)+'px,'+sy.toFixed(2)+'px)'
 const fl=Math.max(seg(t,T.slam,T.slam+.1)<1&&t>=T.slam?.3*(1-seg(t,T.slam,T.slam+.1)):0,t>=T.press&&t<T.press+.12?.38*(1-seg(t,T.press,T.press+.12)):0,t>=T.click&&t<T.click+.08?.25*(1-seg(t,T.click,T.click+.08)):0)
 $('#flash').style.opacity=fl

 // Sheet and die. The opening pivots on the punched hole; the close pivots on the sheet centre.
 const table=$('#table'),sheet=$('#sheet'),end=t>=T.edges[6]
 table.style.display=(t<T.type+.1||end)?'':'none'
 let dz,dx=0,dy=0,rx=0,ry=0,rz=0,sh=0
 if(!end){
  const z=seg(t,T.slam+.05,T.dive),d=inn(seg(t,T.dive-.1,T.type+.05))
  const s=mix(.82,1,out(seg(t,-.3,T.slam)))*mix(1,1.22,io(z))*Math.exp(d*5.2),tilt=mix(34,0,io(seg(t,T.slam,T.type-.05)))
  const c=io(seg(t,T.slam,T.dive+.1))
  sheet.style.transformOrigin=HOLE[0]+'px '+HOLE[1]+'px'
  sheet.style.transform='translate('+mix(0,960-410-HOLE[0],c)+'px,'+mix(0,540-288-HOLE[1],c)+'px) scale('+s+') rotateX('+tilt+'deg) rotateZ('+(mix(-7,0,c)+mix(-16,0,out(seg(t,-.3,T.slam))))+'deg)'
  const f=inn(seg(t,-.45,T.slam)),l=io(seg(t,T.lift,T.dive+.05))
  dz=mix(1000,0,f)+l*900;dx=mix(-240,0,f)+l*260;dy=mix(150,0,f)-l*1250
  rx=mix(30,0,f)-l*78;ry=mix(-46,0,f);rz=mix(34,0,f)+l*10;sh=mix(-.6,.5,f)+l*1.4
  $('#blank').style.opacity=t<T.slam?1:0
 }else{
  const a=(t<T.settle?mix(-90,0,back(seg(t,T.edges[6],T.settle))):0)
  const up=io(seg(t,T.rise,T.rise+.4)),sway=up*16*Math.sin((t-T.rise-.2)*1.25),s=mix(.92,.6,up)*(1+.012*Math.sin((t-T.rise)*1.7))
  sheet.style.transformOrigin='550px 252px'
  sheet.style.transform='translate(0,'+mix(0,-190,up)+'px) scale('+s+') rotateX('+mix(0,9+3*Math.cos((t-T.rise)*1.1),up)+'deg) rotateY('+(a+sway)+'deg) rotateZ('+mix(-5,-2.2,up)+'deg)'
  const f=inn(seg(t,T.press-.3,T.press))
  dz=mix(1500,0,f);dx=mix(420,0,f);dy=mix(-520,0,f);rx=mix(40,0,f);rz=mix(-32,0,f);ry=mix(-60,0,f)
  sh=mix(-.4,.5,f)+sway/11
  $('#blank').style.opacity=0
 }
 die.style.display=(end&&t<T.press-.3)?'none':''
 die.style.transform='translate3d('+dx+'px,'+dy+'px,'+dz+'px) rotateX('+rx+'deg) rotateY('+ry+'deg) rotateZ('+rz+'deg)'
 sheen.style.backgroundPosition=(100-sh*100)+'% 0'
 const h=cl(dz/1100);$('#shadow').style.cssText='opacity:'+(die.style.display?0:mix(.5,.12,h))+';filter:blur('+mix(5,46,h)+'px);transform:translate('+(dx*.5+mix(8,70,h))+'px,'+(dy*.5+mix(10,90,h))+'px)'

 // Oversized phrase. It lands exactly on the real field value, then the camera pulls the real page out of it.
 const ty=$('#type'),F=FIELD.font*S0;ty.style.display=t>=T.type-.05&&t<T.out&&!HIDE.type?'':'none';ty.style.fontSize=F+'px'
 if(ty.style.display===''){$('#hr').style.width=HW[1]*F+'px';const w=ty.offsetWidth,vw=w-ty.firstElementChild.offsetWidth
  const x1=960-w+vw/2,p=out(seg(t,T.type-.05,T.land))
  ty.style.transform='translate('+mix(1750,x1,p)+'px,'+(540-F*.5+F*TYPEDY)+'px)'
  const rl=back(seg(t,T.roll,T.roll+.16)),hb=$('#hr').children;$('#hr').firstChild.style.marginTop=-rl+'em';$('#hr').style.width=mix(HW[0],HW[1],cl(rl))*F+'px'
  const k=seg(t,T.land,T.open+.05);ty.style.color='rgb('+[mix(215,15,k),mix(243,26,k),mix(107,19,k)].map(Math.round)+')'}

 // Real NightShift page under one camera; its rows, status and button move on their own clocks.
 const rig=$('#rig'),uiw=$('#uiw'),on=t>=T.land&&t<T.edges[6];rig.style.visibility=on&&!HIDE.ui?'visible':'hidden'
 if(on){const [cx,cy,s]=cam(t);uiw.style.transform='translate('+(960-cx*s)+'px,'+(540-cy*s)+'px) scale('+s+')'
  const ir=out(seg(t,T.land,T.open+.08)),fold=io(seg(t,T.fold,T.edges[0]))
  if(t<T.out)uiw.style.clipPath='circle('+(ir*80)+'px at '+cx+'px '+cy+'px)'
  else if(fold>0){const hw=mix(960/s,180,fold),hh=mix(540/s,279,fold);uiw.style.clipPath='inset('+(cy-hh)+'px '+(1100-cx-hw)+'px '+(860-cy-hh)+'px '+(cx-hw)+'px round '+fold*9+'px)'}
  else uiw.style.clipPath='none'
  if(ghost){const p=seg(t,T.row,T.row+.3);ghost.style.transform='translateX('+(-1200*inn(seg(t,T.row+.08,T.row+.34)))+'px)';ghost.line.style.transform='scaleX('+out(seg(t,T.row-.12,T.row+.06))+')'
   ghost.style.opacity=t>T.row+.36?0:1
   const r=row();if(r){r.style.transform='translateY('+(89*(1-back(seg(t,T.row+.1,T.row+.42))))+'px)';r.style.position='relative'
    const b=r.querySelector('button'),pr=t>=T.click-.06?1-.14*Math.exp(-(t-T.click+.06)*14)*Math.cos((t-T.click+.06)*30):1;b.style.transform='scale('+pr+')'}}
  // Spin: each half-turn swaps the face while the card is edge-on.
  let ang=0,k=0;const E=T.edges
  if(t>=T.fold){if(t<E[0])ang=90*inn(seg(t,T.fold,E[0]));else{let i=0;while(i<5&&t>=E[i+1])i++;ang=90+180*(i+seg(t,E[i],E[i+1]))}
   k=Math.floor((ang+90)/180)}
  const spin=$('#spin');rig.style.perspective=t>=T.fold?'2200px':'none'
  const bob=t>=E[0]?Math.sin((t-E[0])*3.6)*70:0
  spin.style.transform=t>=T.fold?'translate('+bob+'px,'+(-Math.abs(bob)*.25)+'px) rotateZ('+(t>=E[0]?mix(-5,6,seg(t,E[0],E[6])):-5*fold)+'deg) rotateY('+ang+'deg) scale('+(1+.05*Math.sin(ang*Math.PI/180)**2)+')':'none'
  spin.style.transformOrigin='960px 540px'
  ;[...spin.children].forEach((f,i)=>{f.style.visibility=on&&i===k&&!HIDE.ui?'visible':'hidden';f.style.transform=i%2?'rotateY(180deg)':'none';f.style.transformOrigin='960px 540px'})
  const g=$('#glow');g.style.opacity=seg(t,T.fold,E[0])*.55;g.style.background='radial-gradient(closest-side at 50% 50%,'+glowColors[Math.min(k,7)]+',transparent)'
 }else{$('#glow').style.opacity=end?.3:0;for(const f of $('#spin').children)f.style.visibility='hidden'}
 if(end)$('#glow').style.background='radial-gradient(closest-side at 50% 50%,#5d6a70,transparent)'
 $('#stage').style.background=on&&t<T.fold?'#f4f5f0':'#0b110e'

 // Cursor arcs in from the lower right and leaves with the pull-back.
 const cu=$('#cur'),ci=out(seg(t,T.whip+.02,T.click-.05)),co=inn(seg(t,T.back,T.back+.28));cu.style.display=t>T.whip&&t<T.back+.3?'':'none'
 const px=mix(1500,962,ci)+co*700,py=mix(1250,548,ci)-Math.sin(ci*3.1416)*120+co*500,ps=1-.16*Math.exp(-Math.abs(t-T.click)*30)
 cu.style.transform='translate('+px+'px,'+py+'px) scale('+ps+')'
 $('#tag').style.opacity=seg(t,T.out+.1,T.out+.3)*(1-seg(t,T.fold-.1,T.fold))
 // Wordmark wipes on from the left under the pressed die.
 const m=out(seg(t,T.mark,T.mark+.42)),wm=$('#wm');wm.style.display=t>=T.mark?'':'none'
 wm.style.clipPath='inset(0 '+(100-m*100)+'% 0 0)';wm.style.transform='translateX('+mix(-60,0,m)+'px) scale('+(1+.02*seg(t,T.mark,DUR))+')'
 const ws=seg(t,T.mark+.25,T.mark+1.05);$('#wmsh').style.cssText='opacity:'+(ws>0&&ws<1?.9:0)+';background-position:'+(100-ws*100)+'% 0'
 $('#fine').style.opacity=seg(t,T.mark+.6,T.mark+1)
 particles(t)
}
let TYPEDY=0,HIDE={}
window.ready=new Promise(res=>{const f=$('#ui');const go=async()=>{idoc=f.contentDocument;iwin=f.contentWindow;await document.fonts.ready;await idoc.fonts.ready
 await Promise.all([...document.images].map(i=>i.decode().catch(()=>{})))
 const i=idoc.querySelector('input[name=shift]'),cs=iwin.getComputedStyle(i);FIELD.font=parseFloat(cs.fontSize);$('#type').style.fontFamily=cs.fontFamily;$('#type').style.fontWeight=cs.fontWeight
 const q=new URLSearchParams(location.search);for(const k of ['dx','dy'])if(q.has(k))FIELD[k]=+q.get(k);if(q.has('ty'))TYPEDY=+q.get('ty');if(q.has('hide'))HIDE[q.get('hide')]=1
 {const m=document.createElement('canvas').getContext('2d');m.font=cs.fontWeight+' 100px '+cs.fontFamily;HW=[m.measureText('10').width/100,m.measureText('11').width/100]}
 window.info={font:cs.font,pad:cs.paddingLeft};seek(0);res()}
 if(f.contentDocument&&f.contentDocument.readyState==='complete'&&f.contentDocument.querySelector('.row'))go();else f.onload=go})
window.seek=seek;window.DUR=DUR