// Offline renderer: node render.cjs out.mp4 [fps] [sub] [t0] [t1]  — or: node render.cjs --stills dir t,t,t
const {chromium}=require('playwright-core');const {spawn}=require('child_process');const fs=require('fs')
const [,,out,fpsArg='60',subArg='4',t0Arg='0',t1Arg]=process.argv
;(async()=>{
 const b=await chromium.launch({executablePath:'/home/ubuntu/.local/bin/google-chrome',args:['--no-sandbox','--force-color-profile=srgb','--font-render-hinting=none']})
 const p=await b.newPage({viewport:{width:1920,height:1080},locale:'en-US'})
 p.on('pageerror',e=>{console.error('PAGE',e.message);process.exitCode=1})
 await p.goto((process.env.PROOF_URL||'http://localhost:8377/index.html')+(process.env.Q||''));await p.evaluate(()=>window.ready)
 if(out==='--stills'){fs.mkdirSync(fpsArg,{recursive:true});for(const t of subArg.split(',')){await p.evaluate(t=>seek(+t),t);await p.screenshot({path:fpsArg+'/'+(+t).toFixed(3)+'.jpg',type:'jpeg',quality:90})}
  console.log(JSON.stringify(await p.evaluate(()=>window.info)));await b.close();return}
 const fps=+fpsArg,sub=+subArg,dur=await p.evaluate(()=>DUR),t0=+t0Arg,t1=t1Arg?+t1Arg:dur,n=Math.round((t1-t0)*fps)
 // Sub-frames across a 180 degree shutter are averaged into real motion blur.
 const vf=sub>1?'tmix=frames='+sub+",select='eq(mod(n\\,"+sub+")\\,"+(sub-1)+")',setpts=N/"+fps+'/TB,':''
 const ff=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-c:v','mjpeg','-framerate',String(fps*sub),'-i','-','-vf',vf+'format=yuv420p','-r',String(fps),'-frames:v',String(n),'-c:v','libx264','-preset','slow','-crf','14','-profile:v','high','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']})
 // Run forward from zero so page state at t0 matches a full pass.
 for(let f=0;f<Math.round(t0*fps);f++)await p.evaluate(t=>seek(t),f/fps)
 for(let f=0;f<=n;f++)for(let j=0;j<sub;j++){const t=t0+(f+(sub>1?j*.5/sub:0))/fps;await p.evaluate(t=>seek(t),t)
  const buf=await p.screenshot({type:'jpeg',quality:96});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r))}
 ff.stdin.end();await new Promise(r=>ff.on('close',r));await b.close();console.log('frames',n)
})().catch(e=>{console.error(e);process.exit(1)})