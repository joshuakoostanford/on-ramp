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
  plugins: [react(), offlineEntry()],
  build: {
    assetsInlineLimit: Infinity,
    modulePreload: false,
    rollupOptions: { output: { format: 'iife', inlineDynamicImports: true } },
  },
})
