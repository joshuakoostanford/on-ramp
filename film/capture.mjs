// Camera negatives. Every product plate is sampled from the running application.
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, '.shots', 'launch')
const url = process.env.FILM_ORIGIN || 'http://127.0.0.1:4174'
await mkdir(out, { recursive: true })
const browser = process.env.FILM_CDP
  ? await chromium.connectOverCDP(process.env.FILM_CDP)
  : await chromium.launch({ executablePath: process.env.CHROME_BIN || 'google-chrome', args: ['--no-sandbox', '--disable-dev-shm-usage'] })
const context = await browser.newContext({
  viewport: { width: 1600, height: 1250 }, deviceScaleFactor: 2,
  locale: 'en-US', timezoneId: 'America/Los_Angeles', reducedMotion: 'reduce', serviceWorkers:'block'
})
const page = await context.newPage()
await page.clock.setFixedTime(new Date('2026-11-02T19:00:00Z'))
page.setDefaultTimeout(12000)
const manifest = { revision: execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root}).toString().trim(), plates: {} }
const button = (name) => page.getByRole('button', {name})
async function visit(route) {
  await page.goto(url + '/#/' + route)
  await page.evaluate(() => window.scrollTo(0, 0))
}
async function shoot(name, subject, target) {
  const el = typeof subject === 'string' ? page.locator(subject).first() : subject
  const owner = el.page()
  await owner.bringToFront()
  await el.waitFor()
  await owner.evaluate(() => document.fonts.ready)
  await el.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}))
  await owner.waitForTimeout(850)
  const box = await el.boundingBox()
  const hit = target && await target.boundingBox()
  const click = hit && [(hit.x + hit.width * .5 - box.x) / box.width, (hit.y + hit.height * .5 - box.y) / box.height]
  const scroll = await owner.evaluate(() => ({x:window.scrollX,y:window.scrollY}))
  await owner.screenshot({path:path.join(out,name+'.png'),fullPage:true,
    clip:{x:box.x+scroll.x,y:box.y+scroll.y,width:box.width,height:box.height}})
  manifest.plates[name] = { width:box.width, height:box.height, click, copy:(await el.innerText()).slice(0,3500) }
  console.log(name, Math.round(box.width), Math.round(box.height))
}
try {
  await visit('student/start')
  await shoot('intake', '.onboarding', button(/Maya.s demo answers/))
  await button(/Maya.s demo answers/).click()
  await shoot('route', '.first-route')
  await visit('student')
  await button(/^15\s*min/i).click()
  await shoot('minutes', '.route-dispatch')
  const blocker=button(/Lovable credits expired/)
  await shoot('route-before','.planned-map')
  await shoot('blocker-before','.blocker-controls',blocker)
  await blocker.click()
  await shoot('route-after','.planned-map')
  await shoot('blocker-after','.blocker-panel')
  const routeCopy = manifest.plates['route-after'].copy
  if (!routeCopy.includes('Google Forms')) throw new Error('The new route did not recommend Google Forms')
  await page.emulateMedia({reducedMotion:'no-preference'})
  await visit('student/build')
  await page.reload()
  await shoot('brief', '.build-split', button(/Build first prototype/))
  await button(/Build first prototype/).click()
  const embed = page.locator('.build-viewport iframe')
  await embed.waitFor()
  const embedded = await (await embed.elementHandle()).contentFrame()
  await embedded.locator('.assemble .rows .row').first().waitFor()
  await embedded.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(1400)
  await embed.scrollIntoViewIfNeeded()
  // Photograph the actual iframe document at its CSS viewport size. A separate
  // page keeps the outer page's compositor from caching the first iframe frame.
  const reel = await context.newPage()
  await reel.setViewportSize(await embedded.evaluate(()=>({width:innerWidth,height:innerHeight})))
  await reel.emulateMedia({reducedMotion:'no-preference'})
  const source=await embed.getAttribute('srcdoc')
  await reel.setContent(source.replace('</head>','<style>*{animation-play-state:paused!important}</style></head>'))
  await reel.evaluate(()=>document.fonts.ready)
  await reel.evaluate(()=>{
    window.tracks = document.getAnimations().map(a=>[a.effect.target,a.effect.getTiming().delay])
  })
  for (let i=0;i<39;i++) {
    // Seek the actual generated site's CSS animation tracks at the film frame rate.
    const tracks = await reel.evaluate(ms => {
      const tracks=window.tracks
      for (const [node,delay] of tracks) node.style.animationDelay=(delay-ms)+'ms'
      return tracks.length
    },i*1000/30)
    if (!tracks) throw new Error('The generated site has no assembly animation')
    await reel.screenshot({path:path.join(out,'build-motion-'+i+'.png')})
  }
  await reel.close()
  await page.emulateMedia({reducedMotion:'reduce'})
  await shoot('built', '.build-split')
  const deskBox = await page.locator('.build-split').boundingBox()
  const frameBox = await embed.boundingBox()
  manifest.plates.built.viewport = [(frameBox.x-deskBox.x)/deskBox.width,
    (frameBox.y-deskBox.y)/deskBox.width, frameBox.width/deskBox.width]
  // Export exactly what the builder produced. Film the interactive offline site.
  const download = page.waitForEvent('download')
  await button(/Download HTML/).click()
  const exported = path.join(out, 'nightshift.html')
  await (await download).saveAs(exported)
  const site = await context.newPage()
  await site.setViewportSize({width:1100,height:1100})
  await site.goto('file://'+exported)
  await shoot('site', site.locator('body'))
  await site.getByLabel('Shift end time').fill('23:00')
  await shoot('filtered', site.locator('body'),site.getByRole('button', {name:/Join Midnight writing room/i}))
  await site.getByRole('button', {name:/Join Midnight writing room/i}).click()
  await shoot('joined', site.locator('body'))
  await site.close()
  await page.bringToFront()
  await page.setViewportSize({width:1120,height:1000})
  await page.reload()
  // The same commands the classroom director uses for the synthetic mentorship beat.
  await visit('present')
  await button(/Explore at my pace/).click()
  for(let i=0;i<3;i++) await button(/^Next\s*→/).click()
  await shoot('mentor', '.handoff-map')
  await button(/^Exit$/).click()
  await visit('campus/succession')
  await page.getByLabel('Handoff station').selectOption('foothill')
  for(let i=0;i<5 && await button(/^Advance to/).count();i++) await button(/^Advance to/).click()
  await shoot('vacant','.handoff-box',button(/Assign successor/))
  await button(/Assign successor/).click()
  await shoot('assigned','.handoff-box',button(/Transfer to/))
  for(let i=1;i<10 && await button(/Transfer to/).count();i++){
    await button(/Transfer to/).click()
    await shoot('pass'+i,'.handoff-box',page.locator('.torch-signal'))
  }
  await visit('campus/replication')
  await page.getByLabel('New campus').fill('North Campus')
  await button(/Generate plan and add station/).click()
  await shoot('expansion','.replication-map')
  await visit('mission')
  await button(/Foothill College,/).click()
  await page.evaluate(()=>document.activeElement?.blur())
  await shoot('network','.mc-map-view',page.locator('.mc-focus-ring'))
  await visit('observatory')
  await shoot('flow','.obs-flow')
  await visit('finance/stress')
  await button(/Sponsor withdraws/).click()
  await shoot('finance','.finance-stress-layout')
  await visit('simulator')
  await button(/Three years/).click()
  await shoot('horizon','.sim-timeline')
  await shoot('worlds','.sim-worlds')
  await shoot('future','#sim-verdict')
  await shoot('result','.sim-verdict-world:last-child')
  // These are the facts carried by the picture edit. Fail the capture if a
  // changed seed, route or app revision tells a different story.
  for(const [plate,terms] of Object.entries({
    'route-before':['Lovable'], 'blocker-before':['Lovable credits expired'],
    filtered:['Midnight writing room'], joined:['Leave'],
    mentor:['Sam'], pass4:['Jordan Patel','Service continues','100/100'],
    network:['Menlo','Foothill'], result:['Local workshops continue','volunteer hours']
  })) {
    for(const term of terms)if(!manifest.plates[plate].copy.includes(term)) {
      throw new Error(plate+' no longer contains '+term)
    }
  }
  await visit('launch')
  const mark = await page.locator('.theatre-slate svg').evaluate(async node => {
    const svg = node.cloneNode(true)
    svg.setAttribute('xmlns','http://www.w3.org/2000/svg')
    svg.setAttribute('width','1880')
    svg.setAttribute('height','296')
    svg.setAttribute('color','white')
    svg.setAttribute('stroke-width','6')
    const image = new Image()
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg.outerHTML)
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width=1880; canvas.height=296
    canvas.getContext('2d').drawImage(image,0,0)
    return canvas.toDataURL('image/png').split(',')[1]
  })
  await writeFile(path.join(out,'wordmark.png'),Buffer.from(mark,'base64'))
  await writeFile(path.join(out,'manifest.json'), JSON.stringify(manifest,null,2))
} finally {
  await context.close()
  await browser.close()
}
