import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const publicDir=fileURLToPath(new URL('./public/',import.meta.url))
function publicFiles(dir=''):string[]{
  return readdirSync(join(publicDir,dir)).flatMap(name=>{
    const file=dir+name
    return statSync(join(publicDir,file)).isDirectory()?publicFiles(file+'/'):[file]
  })
}

function offlineEntry(): Plugin {
  return {
    name: 'offline-entry',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = bundle['index.html']
      if (html?.type === 'asset' && typeof html.source === 'string') {
        html.source = html.source.replace(/<script type="module"(?: crossorigin)? src="/g, '<script defer src="')
          .replace(/(<link rel="stylesheet") crossorigin/g,'$1')
      }
      const plates=['recto','verso'].map(name=>'data:image/webp;base64,'+readFileSync(new URL(`./public/press/${name}.webp`,import.meta.url)).toString('base64'))
      this.emitFile({type:'asset',fileName:'press/offline-plates.js',source:`window.__transferPlates=${JSON.stringify(plates)};`})
      const files=publicFiles().filter(name=>!name.match(/\.(mp4|mov)$/i))
      const hash=createHash('sha256').update(Object.keys(bundle).sort().join(';'))
      files.forEach(name=>hash.update(name).update(readFileSync(join(publicDir,name))))
      this.emitFile({type:'asset',fileName:'sw.js',source:`
const root=self.registration.scope, prefix='on-ramp:'+root+':', cache=prefix+'${hash.digest('hex').slice(0,16)}';
const entries=${JSON.stringify([...Object.keys(bundle),...files])}.map(f=>new URL(f,root).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(entries))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(prefix)&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url), index=new URL('index.html',root).href;
  url.hash='';
  if(e.request.mode==='navigate')url.search='';
  const key=e.request.mode==='navigate'&&url.href===root?index:url.href;
  if(entries.includes(key))e.respondWith(caches.open(cache).then(c=>c.match(key)).then(hit=>hit||fetch(e.request)));
});`})
    },
  }
}

export default defineConfig({
  base: './',
  define:{__FILM_INCLUDED__:existsSync(join(publicDir,'film/on-ramp-launch.mp4'))},
  server: { allowedHosts: ['.preview.devinapps.com'] },
  preview: { allowedHosts: ['.preview.devinapps.com'] },
  plugins: [react(), offlineEntry()],
  build: {
    cssCodeSplit: false,
    assetsInlineLimit: (name) => /\.woff2?$/.test(name) ? true : undefined,
    modulePreload: false,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
  },
})
