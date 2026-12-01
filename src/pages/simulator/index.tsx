import { RouteShell } from '../RouteShell'
import { SignBand } from '../../ui/SignBand'

export default function SimulatorPage() {
  return <>
    <SignBand code="X" title="Continuity Simulator" />
    <RouteShell title="Continuity Simulator" label="simulator" description="See what happens when a lead leaves or funding drops." />
  </>
}
