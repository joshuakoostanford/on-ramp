// Bake the WebGL lens passes to an intraframe reel before the HTML edit.
// HyperFrames can then seek any frame without a live software GPU or clock.
import { chromium } from 'playwright-core'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..')
const width=Number(process.env.OPTICS_WIDTH||1920)
const fps=Number(process.env.FILM_FPS||24)
if(![24,30].includes(fps))throw Error('FILM_FPS must be 24 or 30')
const frameCount=10*fps
const out=process.env.OPTICS_OUT||path.join(root,'.shots/reel/edit/media/optics.mp4')
const browser=process.env.FILM_CDP?await chromium.connectOverCDP(process.env.FILM_CDP):
 await chromium.launch({executablePath:process.env.CHROME_BIN||'google-chrome',args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const context=await browser.newContext({viewport:{width:1920,height:1080}})
const page=await context.newPage()
const base=process.env.REEL_ORIGIN||'http://127.0.0.1:4190'
let encode
try{
 await page.goto(base+'/optics.html?opticsWidth='+width+'&bake=1')
 await page.waitForFunction(()=>window.drawReel||window.filmError,null,{timeout:90000})
 const error=await page.evaluate(()=>window.filmError);if(error)throw Error(error)
 encode=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','13','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-g','12',out],{stdio:['pipe','inherit','inherit']})
 const finish=once(encode,'close')
 for(let frame=0;frame<frameCount;frame++){
   const data=await page.evaluate(t=>{window.drawReel(t);return document.querySelector('canvas').toDataURL('image/jpeg',.97).split(',')[1]},frame/fps)
   if(!encode.stdin.write(Buffer.from(data,'base64')))await once(encode.stdin,'drain')
   if(frame%(2*fps)===0)console.log(frame+'/'+frameCount)
 }
 encode.stdin.end();if((await finish)[0])throw Error('Optics encode failed')
}finally{await context.close();await browser.close()}
