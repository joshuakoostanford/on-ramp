// Camera negatives. Every product plate is sampled from the running application.
import { chromium } from 'playwright-core'
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.resolve(process.env.FILM_PLATES || path.join(root,'.shots','classroom'))
const url = process.env.FILM_ORIGIN || 'http://127.0.0.1:4176'
const app = process.env.FILM_APP || path.resolve(root,'../on-ramp-capture')
const revision = execFileSync('git',['rev-parse','HEAD'],{cwd:app}).toString().trim()
if(revision!=='26ac96a71cca14e4e2badc10d4ab10eb7e294f24')throw new Error('Wrong product revision')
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
const manifest = { revision: revision, plates: {} }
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
  await owner.waitForTimeout(/^(month|date)-/.test(name)?70:520)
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
  await visit('')
  const grip=button(/Lift the die to inspect/)
  await grip.focus()
  await grip.press('ArrowRight')
  await shoot('die-closed','.press-camera')
  await grip.click()
  if(await grip.getAttribute('aria-pressed')!=='true')throw Error('Matrix failed to lift')
  await shoot('die-lifted','.press-camera')
  await visit('student/start')
  await shoot('intake', '.onboarding', button(/Maya.s demo answers/))
  await button(/Maya.s demo answers/).click()
  await shoot('route', '.first-route')
  await visit('student')
  await button(/^15\s*min/i).click()
  await shoot('minutes', '.route-dispatch')
  await page.getByText('Your route',{exact:true}).filter({hasNot:page.locator('svg')}).and(page.locator('summary')).click()
  await page.locator('summary').filter({hasText:'Simulate an interruption'}).click()
  const blocker=button(/Lovable credits expired/)
  await shoot('route-before','.planned-map')
  await shoot('blocker-before','.blocker-controls',blocker)
  await blocker.click()
  await shoot('route-after','.planned-map')
  await shoot('blocker-after',page.locator('details').filter({has:blocker}))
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
  const source=await embed.getAttribute('srcdoc')
  await embed.scrollIntoViewIfNeeded()
  // Photograph the actual iframe document at its CSS viewport size. A separate
  // page keeps the outer page's compositor from caching the first iframe frame.
  const reel = await context.newPage()
  await reel.setViewportSize(await embedded.evaluate(()=>({width:innerWidth,height:innerHeight})))
  await reel.emulateMedia({reducedMotion:'no-preference'})
  await reel.setContent(source.replace('</head>','<style>*{animation-play-state:paused!important}</style></head>'))
  await reel.evaluate(()=>document.fonts.ready)
  await reel.evaluate(()=>{
    window.tracks = document.getAnimations().map(a=>[a.effect.target,a.effect.getTiming().delay])
  })
  for (let i=0;i<39;i++) {
    // Sample 39 phases covering the live builder’s entire 2.9-second reveal.
    const tracks = await reel.evaluate(ms => {
      const tracks=window.tracks
      for (const [node,delay] of tracks) node.style.animationDelay=(delay-ms)+'ms'
      return tracks.length
    },i*2900/38)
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
  await button(/Download (?:HTML|V\d+)/).click()
  const exported = path.join(out, 'nightshift.html')
  await (await download).saveAs(exported)
  const site = await context.newPage()
  await site.setViewportSize({width:1100,height:1100})
  await site.goto('file://'+exported)
  await shoot('site', site.locator('body'))
  await site.locator('input[name=shift]').fill('23:00')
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
  const accept=button(/Accept as|Transfer to/)
  await shoot('assigned','.handoff-box',accept)
  for(let i=1;i<10 && await accept.count();i++){
    await accept.click()
    await shoot('pass'+i,'.handoff-box',page.locator('.torch-signal'))
  }
  await page.getByRole('link',{name:/Set up workshop/}).click()
  await button(/Start workshop at Foothill/i).click()
  await shoot('hosted-room','.live-board')
  await button(/Start timer/).click()
  await page.waitForTimeout(1100)
  await shoot('running-room','.live-board')
  await button(/Next exercise/).click()
  await shoot('next-exercise','.live-board')
  await visit('simulator')
  const slider=page.getByRole('slider',{name:'Simulation month'})
  for(let month=0;month<=36;month++){
    if(month)await slider.press('ArrowRight')
    if(await slider.inputValue()!==String(month))throw Error('Scrubber did not move to '+month)
    await shoot('month-'+month, '.sim-timeline')
    await shoot('date-'+month,'.sim-brief')
  }
  // These are the facts carried by the picture edit. Fail the capture if a
  // changed seed, route or app revision tells a different story.
  for(const [plate,terms] of Object.entries({
    'route-before':['Lovable'], 'blocker-before':['Lovable credits expired'],
    filtered:['Midnight writing room'], joined:['Leave'],
    mentor:['Sam'], pass4:['Jordan Patel','Handover complete','100/100'],
    'hosted-room':['Jordan Patel'],
    'running-room':['Pause timer'], 'date-19':['founding team leaves'], 'month-36':['Three years']
  })) {
    for(const term of terms)if(!manifest.plates[plate].copy.toLowerCase().includes(term.toLowerCase())) {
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
