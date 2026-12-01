import { Route, Routes } from 'react-router-dom'
import { StudioBar } from '../StudioBar'
import { RouteShell } from '../RouteShell'
import { Budget } from './Budget'
import { Stress } from './Stress'
import './finance.css'

const links = [['/finance', 'Annual model'], ['/finance/stress', 'Stress test']] as const

export default function FinancePage() {
  return <main id="main-content" className="obs-studio finance-studio">
    <StudioBar code="O" title="Financial Sustainability Lab" links={[...links, ['/observatory', 'Impact Observatory']]} />
    <Routes>
      <Route index element={<Budget />} />
      <Route path="stress" element={<Stress />} />
      <Route path="*" element={<RouteShell nested title="Stop not found" label="Financial Lab" description="Choose a stop on the Operating line." />} />
    </Routes>
  </main>
}
