import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { resolve, extname, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const root=resolve('dist'), entry=resolve(root,'index.html')
await readFile(entry)
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg'}
const server=createServer(async(req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname
  const file=resolve(root,'.'+(name==='/'?'/index.html':name))
  if(!file.startsWith(root+sep)){res.writeHead(403).end();return}
  try{const bytes=await readFile(file);res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream'}).end(bytes)}
  catch{res.writeHead(404).end()}
})
await new Promise(done=>server.listen(0,'127.0.0.1',done))
const origin=`http://127.0.0.1:${server.address().port}/`
const browser=await chromium.launch({channel:process.env.CHROME_BIN?undefined:'chrome',executablePath:process.env.CHROME_BIN,
  args:['--disable-webgl']}).catch(error=>{server.close();throw error})
try{
  for(const mode of ['direct-file','service-worker']){
    const touch=mode==='service-worker'
    const context=await browser.newContext({reducedMotion:'reduce',hasTouch:touch,viewport:{width:1280,height:720}})
    const page=await context.newPage(), errors=[], external=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))external.push(r.url())})
    page.setDefaultTimeout(10000)
    const base=mode==='direct-file'?pathToFileURL(entry).href:origin
    if(mode==='service-worker'){
      await page.goto(base)
      await page.evaluate(()=>navigator.serviceWorker.ready)
      await page.waitForFunction(()=>!!navigator.serviceWorker.controller)
    }
    await context.setOffline(true)
    await page.goto(base+'#/')
    await page.reload({waitUntil:'domcontentloaded'})
    await page.locator('main h1').first().waitFor()
    const fonts=await page.evaluate(async()=>{await document.fonts.ready;return [...document.fonts].some(font=>font.status==='loaded')})
    assert.ok(fonts,'Bundled stylesheet and fonts must load offline')
    for(const path of ['/','/student']){
      await page.goto(base+'#'+path)
      const grip=page.getByRole('button',{name:/Inspect the engraved transfer/}),lens=page.locator('.die-loupe')
      await grip.waitFor()
      if(touch){
        await grip.tap()
        assert.equal(await grip.getAttribute('aria-pressed'),'true')
      }else{
        await grip.hover()
      }
      await page.waitForFunction(()=>getComputedStyle(document.querySelector('.die-loupe')).opacity==='1')
      assert.ok(await lens.locator('img').evaluate(el=>el.complete&&el.naturalWidth>1000&&el.offsetWidth>el.closest('.die-orbit').offsetWidth))
      if(touch)await grip.tap()
      else{
        await grip.press('ArrowRight')
        assert.ok(await page.locator('.press-camera').evaluate(el=>parseFloat(el.style.getPropertyValue('--u'))>.5))
      }
    }
    await page.goto(base+'#/')
    await page.setViewportSize({width:390,height:844})
    await page.getByRole('button',{name:'Workspaces',exact:true}).click()
    const menu=page.getByRole('dialog',{name:'Workspaces'})
    await menu.getByText('NGF program tools',{exact:true}).click()
    await menu.getByRole('link',{name:/Impact Observatory/}).click()
    await page.locator('.obs-flow-name').first().waitFor()
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Participation chart overflows on mobile')
    const switcher=page.getByRole('button',{name:'Workspaces',exact:true})
    await switcher.focus()
    await page.keyboard.press('Enter')
    await menu.waitFor()
    await page.keyboard.press('Escape')
    assert.ok(await switcher.evaluate(el=>el===document.activeElement),'Workspace switcher must restore keyboard focus')
    await switcher.click()
    await menu.getByRole('link',{name:/Continuity Simulator/}).click()
    const slider=page.getByRole('slider',{name:'Simulation month'})
    await slider.focus()
    await page.keyboard.press('Home')
    await page.keyboard.press('ArrowRight')
    assert.equal(await slider.inputValue(),'1')
    assert.equal(await page.getByRole('slider').count(),1,'Simulator must have a single month scrubber')
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Timeline overflows on mobile')
    await page.setViewportSize({width:1280,height:720})
    for(const [name,marker] of Object.entries({'student/build':'.student-studio','campus/succession':'.campus-studio',mission:'.mission',observatory:'.obs-studio',finance:'.finance-studio',simulator:'.sim-page',present:'.demo-hub',launch:'.launch-theatre'})){
      await page.evaluate(hash=>location.hash='/'+hash,name)
      await page.locator(`main${marker}`).waitFor()
      assert.ok(!await page.getByText('This copy couldn’t open.').count())
    }
    assert.deepEqual(errors,[]);assert.deepEqual(external,[])
    await context.close()
    console.log(`${mode}: offline entry, styles, fonts, studio routes; no external requests`)
  }
}finally{await browser.close();server.close()}
