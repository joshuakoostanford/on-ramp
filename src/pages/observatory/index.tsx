import { Route, Routes } from 'react-router-dom'
import { StudioBar } from '../StudioBar'
import { RouteShell } from '../RouteShell'
import { Flow } from './Flow'
import { Longitudinal, Multiplier, Theory } from './Models'

const links = [
  ['/observatory', 'Impact flow'],
  ['/observatory/longitudinal', 'Longitudinal impact'],
  ['/observatory/theory', 'Theory of change'],
  ['/observatory/multiplier', 'Impact multiplier'],
] as const

export default function ObservatoryPage() {
  return <main id="main-content" className="obs-studio">
    <StudioBar code="O" title="Impact Observatory" links={[...links, ['/finance', 'Financial Lab']]} />
    <Routes>
      <Route index element={<Flow />} />
      <Route path="longitudinal" element={<Longitudinal />} />
      <Route path="theory" element={<Theory />} />
      <Route path="multiplier" element={<Multiplier />} />
      <Route path="*" element={<RouteShell nested title="Stop not found" label="Impact Observatory" description="Choose a stop on the Evidence line." />} />
    </Routes>
  </main>
}
