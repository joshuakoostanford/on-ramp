// All framing coordinates are CSS pixels in the captured application. The
// camera moves through the negatives at their original aspect ratios.
const W=1920, H=1080
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>(x=clamp(x),x*x*(3-2*x))
const mix=(a,b,p)=>a+(b-a)*p
const between=(t,a,b)=>smooth((t-a)/(b-a))
function interpolate(t,keys){
  let i=1
  while(i<keys.length-1 && keys[i][0]<t)i++
  const [a,b]=[keys[i-1],keys[i]]
  return a.slice(1).map((v,k)=>mix(v,b[k+1],between(t,a[0],b[0])))
}

export async function makeProduct(canvas){
  const ctx=canvas.getContext('2d',{alpha:false})
  const manifest=await (await fetch('media/manifest.json')).json()
  const images={}, dims={}
  async function add(name,file,width){
    const image=new Image()
    image.src='media/'+file
    await image.decode()
    images[name]=image
    dims[name]=[width,width*image.height/image.width]
  }
  const names=['brief','built','route-before','route-after','blocker-before','blocker-after',
    'site','filtered','joined','mentor','vacant','assigned','pass1','pass2','pass3','pass4',
    'hosted-room','running-room','next-exercise']
  for(let m=0;m<=36;m++)names.push('month-'+m,'date-'+m)
  await Promise.all([...names.map(n=>add(n,n+'.webp',manifest.plates[n].width)),
    ...Array.from({length:39},(_,i)=>add('assembly'+i,'build-motion-'+i+'.webp',1310)),
    add('foothill','foothill-room-print.webp',1092),add('menlo','menlo-room-print.webp',606),
    add('matrix','matrix.webp',1656),add('mark','wordmark.png',1880)])
  function rect(col,x,y,w,h){ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
  function bg(col){rect(col,0,0,W,H)}
  function plate(name,x=0,y=0,w=dims[name][0]){
    ctx.drawImage(images[name],x,y,w,w*dims[name][1]/dims[name][0])
  }
  function lens([x,y,z,r=0],draw){
    ctx.save();ctx.translate(960,540);ctx.rotate(r*Math.PI/180);ctx.scale(z,z);ctx.translate(-x,-y);draw();ctx.restore()
  }
  function ring(x,y,t,start,color='#ddea79'){
    const p=clamp((t-start)/.47)
    if(p<=0||p>=1)return
    ctx.save();ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.globalAlpha=1-p
    ctx.beginPath();ctx.arc(x,y,7+p*23,0,Math.PI*2);ctx.stroke();ctx.restore()
  }
  // An accelerating edge reveals the next section while both cameras keep moving.
  function travel(t,start,duration,first,second,vertical=false){
    if(t<=start){first();return}
    if(t>=start+duration){second();return}
    const p=between(t,start,start+duration),len=vertical?H:W
    ctx.save();ctx.translate(vertical?0:-p*len,vertical?-p*len:0);first();ctx.restore()
    ctx.save();ctx.translate(vertical?0:(1-p)*len,vertical?(1-p)*len:0);second();ctx.restore()
  }
  const studio='#233442',desk='#101920',paper='#f1f3f4'
  function label(words,x=100,y=130,color='#b9d9ed'){
    ctx.font='500 24px Mono';ctx.fillStyle=color;ctx.fillText(words,x,y)
  }
  function caption(words,x,y,size=52){
    ctx.font='580 '+size+'px Grotesque';ctx.fillStyle='#f0f0e7';ctx.fillText(words,x,y)
  }
  function idea(t){
    bg('#0c1010')
    lens(interpolate(t,[[10,678,86,2.17,0],[11.35,650,110,2.18,0],[12.95,493,188,2.25,-.45]]),()=>plate('brief'))
    label('MAYA’S PROJECT BRIEF',99,95)
  }
  function route(t){
    bg('#e2e8ec')
    const k=[[12.52,408,170,1.96,-.55],[14.4,488,160,2.65,0],
      [15.17,490,173,2.72,0],[16.35,335,300,2.45,-.45],[17.34,334,314,2.51,-.45],
      [18.18,414,307,2.42,0],[19.36,503,243,2.53,0],[20.5,543,236,2.68,0]]
    lens(interpolate(t,k),()=>{
      plate('route-before')
      const p=between(t,17.28,17.97)
      if(p>0){ctx.save();ctx.beginPath();ctx.rect(0,0,1440*p,321);ctx.clip();plate('route-after');ctx.restore()}
      if(t<17.28){plate('blocker-before',8,329);ring(104,354,t,17.1,'#ac411f')}
      else{plate('blocker-after',8,289);ring(104,365,t,17.28,'#ac411f')}
    })
    label('MAYA’S BUILD ROUTE',98,129,'#45535f')
  }
  function builder(t){
    bg(t<22.21?paper:desk)
    if(t<22.21){
      lens(interpolate(t,[[20.1,391,172,2.08,0],[21.50,332,211,2.34,-.3],[22.21,328,223,2.39,-.3]]),()=>{
        plate('brief');ring(94,255,t,22.06,'#316792')
      })
      return
    }
    const [lx,ly,lw]=manifest.plates.built.viewport.map(v=>v*1312)
    lens(interpolate(t,[[22.21,443,292,1.48,-.35],[23.12,471,333,1.57,0],
      [24.1,532,338,1.51,.1],[25.72,493,269,1.83,0]]),()=>{
      plate('built')
      const p=clamp((t-22.21)/2.89)
      plate('assembly'+Math.round(p*38),lx,ly,lw)
    })
  }
  function site(t){
    bg('#f4f5f0')
    lens(interpolate(t,[[25.16,405,220,1.91,0],[26.22,405,206,2.12,0],
      [27.59,388,396,2.08,0],[28.13,367,440,2.23,-.2],[29.51,347,462,2.34,0],
      [30.55,389,530,2.45,0],[31.58,570,530,1.80,0],
      [32.15,566,534,1.86,0],[33.34,391,541,2.24,0]]),()=>{
      const name=t<28.13?'site':t<32.14?'filtered':'joined'
      plate(name);ring(100,425,t,28.13,'#527650');ring(1023,545,t,32.14,'#527650')
    })
  }
  function mentor(t){
    bg(studio)
    label('EXAMPLE STUDENTS',103,155)
    caption('Maya helps Sam start his own route.',103,262)
    lens(interpolate(t,[[33.28,316,43,2.35,-.5],[34.43,387,54,2.15,0],[36.75,635,76,1.97,0],[37.67,665,65,2.08,0]]),()=>{
      plate('mentor')
      const x=mix(552,1031,between(t,33.85,36.36))
      rect(studio,x,-3,1100-x,270)
    })
  }
  function custody(t){
    bg(studio)
    const idx=[38.87,39.44,39.90,40.39].filter(time=>time<=t).length
    const name=t<38.16?'vacant':idx?'pass'+idx:'assigned'
    const k=[[37.1,344,154,2.13,-.35],[38.12,323,149,2.24,0],[38.87,356,277,2.1,.12],
      [39.92,419,239,1.88,0],[40.7,449,242,1.84,0],[42.25,406,247,1.79,0],[43.85,348,310,2.21,-.4],[44.86,302,338,2.51,-.5]]
    lens(interpolate(t,k),()=>plate(name))
    if(t<38.35)label('FOOTHILL   /   WORKSHOP HANDOFF',100,74)
  }
  function prints(t){
    bg('#e0e1d7')
    function mount(name,x,y,w,angle,caption){
      const h=w*dims[name][1]/dims[name][0]
      ctx.save();ctx.translate(x,y);ctx.rotate(angle*Math.PI/180)
      ctx.shadowColor='#38413d58';ctx.shadowBlur=20;ctx.shadowOffsetY=9
      rect('#faf9ee',-18,-18,w+36,h+83);ctx.shadowColor='transparent'
      plate(name,0,0,w);ctx.font='500 24px Mono';ctx.fillStyle='#29362c';ctx.fillText(caption,1,h+42);ctx.restore()
    }
    const p=between(t,44.4,47.53)
    mount('menlo',1186-58*p,183-25*p,445,4-1*p,'MENLO  /  WORKSHOP')
    mount('foothill',153+28*p,139-18*p,948,-3+1.4*p,'FOOTHILL  /  WORKSHOP')
  }
  function room(t){
    bg(desk)
    const name=t<47.89?'hosted-room':t<48.83?'running-room':'next-exercise'
    lens(interpolate(t,[[47.16,274,132,2.58,-.5],[47.97,277,146,2.76,0],
      [49.19,283,149,2.72,0],[50.36,289,150,2.58,0]]),()=>plate(name))
    label('JORDAN OPENS THE ROOM',102,98)
  }
  function years(t){
    bg(desk)
    const m=Math.round(interpolate(t,[[49.98,0],[50.28,0],[51.41,19],[52.54,19],[53.76,36],[55.04,36]])[0])
    lens(interpolate(t,[[49.98,507,192,1.61,.4],[51.43,500,185,1.74,0],[54.71,502,185,1.73,0]]),()=>{
      // Register headings and rails on the same baseline as month copy changes.
      plate('date-'+m,0,0);plate('month-'+m,0,345)
    })
    label('THREE YEARS   /   MODELED CAMPUS WORKSHOPS',95,89)
  }
  function end(t){
    bg(desk)
    const p=between(t,54.71,57.75)
    lens([940,146,.67-.024*p,0],()=>plate('mark'))
    ctx.save();ctx.textAlign='center';ctx.font='540 40px Grotesque';ctx.fillStyle='#e9eae5'
    ctx.fillText('Every idea deserves a way in.',960,710);ctx.restore()
  }
  const scenes=[idea,route,builder,site,mentor,custody,prints,room,years,end]
  const cuts=[[12.54,.57,false],[20.06,.5,true],[25.18,.49,false],[33.31,.41,false],[37.13,.57,true],
    [44.49,.56,true],[47.22,.48,false],[49.98,.5,true],[54.66,.55,false]]
  return t=>{
    ctx.imageSmoothingQuality='high'
    for(let i=0;i<cuts.length;i++){
      const [start,duration,vertical]=cuts[i]
      if(t<=start+duration){
        travel(t,start,duration,()=>scenes[i](t),()=>scenes[i+1](t),vertical)
        if(i===3 && t>=start){
          const p=between(t,start,start+duration)
          ctx.save();ctx.translate(2120-p*4020,522);ctx.rotate(-.24)
          plate('matrix',-522,-268,1090);ctx.restore()
        }
        return
      }
    }
    end(t)
  }
}
