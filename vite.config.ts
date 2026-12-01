import { defineConfig } from 'vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'

function offlineEntry(): Plugin {
  return {
    name: 'offline-entry',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = bundle['index.html']
      if (html?.type === 'asset' && typeof html.source === 'string') {
        html.source = html.source.replace(/<script type="module"(?: crossorigin)? src="/g, '<script defer src="')
      }
    },
  }
}

export default defineConfig({
  base: './',
  server: { allowedHosts: ['.preview.devinapps.com'] },
  preview: { allowedHosts: ['.preview.devinapps.com'] },
  plugins: [react(), offlineEntry()],
  build: {
    cssCodeSplit: false,
    assetsInlineLimit: 4096,
    modulePreload: false,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
  },
})
