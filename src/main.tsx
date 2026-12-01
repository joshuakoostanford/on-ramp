import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/overpass-mono/latin-400.css'
import './styles/global.css'
import './ui/ui.css'
import './ui/system.css'
import { App } from './App'
import './styles/optics.css'
import './styles/pro.css'
import { WorkspaceRecovery } from './ui/WorkspaceRecovery'
import { installMotion } from './ui/motion'
import './styles/narrow.css'

const root = document.getElementById('root')
if (!root) throw new Error('Missing application root')
installMotion()
createRoot(root).render(<StrictMode><WorkspaceRecovery><App /></WorkspaceRecovery></StrictMode>)

if(import.meta.env.PROD && location.protocol!=='file:' && 'serviceWorker' in navigator){
  window.addEventListener('load',()=>{void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(()=>{})})
}
