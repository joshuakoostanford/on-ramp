import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'

const base=process.env.APP_URL??pathToFileURL(resolve('dist/index.html')).href
const browser=await chromium.launch({channel:process.env.CHROME_BIN?undefined:'chrome',executablePath:process.env.CHROME_BIN})
try{
  for(const [width,reducedMotion] of [[1366,'no-preference'],[390,'reduce']]){
    const page=await browser.newPage({viewport:{width,height:820},reducedMotion})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>{
      const start=document.startViewTransition.bind(document)
      document.startViewTransition=update=>{
        const transition=start(update)
        window.transfer=transition
        return transition
      }
    })
    const shot=name=>process.env.SHOT_DIR?page.screenshot({path:join(process.env.SHOT_DIR,`${width}-${name}.png`)}):Promise.resolve()
    await page.goto(base+'#/')
    if(process.env.PUBLIC_BUILD)assert.equal(await page.locator('.press-exposure img,.field-prints img').count(),0)
    await page.locator('.die-face').evaluate(img=>img.decode())
    await page.locator('.die-orbit').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))))
    const grip=page.locator('.die-grip')
    await grip.hover()
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.die-loupe')).opacity==='1')
    await shot('inspect')
    await page.getByRole('link',{name:/Start my project/}).click()
    await page.waitForFunction(()=>!!window.transfer)
    if(reducedMotion==='no-preference'){
      const names=await page.evaluate(async capture=>{
        await window.transfer.ready
        return document.getAnimations().flatMap(a=>{
          if(a.effect?.pseudoElement?.includes('view-transition')){
            if(capture){a.pause();a.currentTime=290}
            return [a.effect.pseudoElement]
          }
          return []
        })
      },!!process.env.SHOT_DIR)
      assert.ok(names.some(n=>n.includes('transfer-die')),'The engraved die must move between the two screens')
      if(process.env.SHOT_DIR){
        await shot('transfer')
        await page.evaluate(()=>document.getAnimations().filter(a=>a.playState==='paused'&&a.effect?.pseudoElement?.includes('view-transition')).forEach(a=>a.play()))
      }
    }
    await page.evaluate(()=>window.transfer.finished)
    await page.getByRole('heading',{name:'What do you care about?'}).waitFor()
    await shot('setup')
    await page.getByRole('button',{name:'Workspaces',exact:true}).click()
    const menu=page.getByRole('dialog',{name:'Workspaces'})
    await menu.getByRole('link',{name:/Run a workshop/}).click()
    await page.locator('.campus-studio').waitFor()
    await page.evaluate(()=>window.transfer.finished)
    await page.getByRole('button',{name:'Workspaces',exact:true}).click()
    await page.getByRole('link',{name:'Try a sample project'}).click()
    await page.getByRole('heading',{name:'NightShift'}).waitFor()
    await page.evaluate(()=>window.transfer.finished)
    await page.locator('.orbit-print').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))))
    assert.equal(await page.getByRole('button',{name:/play|pause|resume|auto|seconds/i}).count(),0)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await shot('sample')
    await page.getByRole('button',{name:/Open NightShift/}).click()
    await page.locator('.build-preview').waitFor()
    await page.getByRole('button',{name:'Exit sample'}).click()
    await page.getByRole('link',{name:/Start my project/}).waitFor()
    await page.locator('.die-face').evaluate(img=>img.decode())
    await page.locator('.die-grip').focus()
    await page.keyboard.press('ArrowRight')
    await page.locator('.die-orbit').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished.catch(()=>{}))))
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('.die-loupe')).opacity==='1')
    await shot('studio')
    assert.deepEqual(errors,[])
    await page.close()
    console.log(`${width}px: project setup, switch workspace, open sample and return; motion preference ${reducedMotion}`)
  }
}finally{await browser.close()}
