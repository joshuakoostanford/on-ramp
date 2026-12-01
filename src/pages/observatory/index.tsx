import { Route, Routes } from 'react-router-dom'
import { Button } from '../../ui/Button'
import { SignBand } from '../../ui/SignBand'
import { RouteShell } from '../RouteShell'
import { Flow } from './Flow'
import { Longitudinal, Multiplier, Theory } from './Models'
import { BranchNav } from './Readouts'

const links = [
  ['/observatory', 'Impact flow'],
  ['/observatory/longitudinal', 'Longitudinal impact'],
  ['/observatory/theory', 'Theory of change'],
  ['/observatory/multiplier', 'Impact multiplier'],
] as const

export default function ObservatoryPage() {
  return <main id="main-content" className="obs-studio">
    <SignBand code="O" title="Impact Observatory" subtitle="Evidence line" actions={<Button to="/finance" variant="quiet">Financial Lab ↗</Button>} />
    <BranchNav label="Evidence line" links={links} />
    <Routes>
      <Route index element={<Flow />} />
      <Route path="longitudinal" element={<Longitudinal />} />
      <Route path="theory" element={<Theory />} />
      <Route path="multiplier" element={<Multiplier />} />
      <Route path="*" element={<RouteShell nested title="Page not found" label="Impact Observatory" description="Choose an Impact Observatory tab above." />} />
    </Routes>
  </main>
}
