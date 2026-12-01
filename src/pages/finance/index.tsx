import { Route, Routes } from 'react-router-dom'
import { Button } from '../../ui/Button'
import { SignBand } from '../../ui/SignBand'
import { RouteShell } from '../RouteShell'
import { BranchNav } from '../observatory/Readouts'
import { Budget } from './Budget'
import { Stress } from './Stress'
import './finance.css'

const links = [['/finance', 'Annual model'], ['/finance/stress', 'Stress test']] as const

export default function FinancePage() {
  return <main id="main-content" className="obs-studio finance-studio">
    <SignBand code="O" title="Financial Sustainability Lab" subtitle="Operating line" actions={<Button to="/observatory" variant="quiet">Impact Observatory ↗</Button>} />
    <BranchNav label="Operating line" links={links} />
    <Routes>
      <Route index element={<Budget />} />
      <Route path="stress" element={<Stress />} />
      <Route path="*" element={<RouteShell nested title="Page not found" label="Financial Lab" description="Choose Annual model or Stress test above." />} />
    </Routes>
  </main>
}
