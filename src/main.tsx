import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/archivo/wdth.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource/martian-mono/latin-400.css'
import './styles/global.css'
import './ui/ui.css'
import { App } from './App'

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root')
createRoot(root).render(<StrictMode><App /></StrictMode>)
