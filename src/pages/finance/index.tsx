import { RouteShell } from '../RouteShell'
import { SignBand } from '../../ui/SignBand'

export default function FinancePage() {
  return <>
    <SignBand code="O" title="Financial Sustainability Lab" />
    <RouteShell title="Financial Sustainability Lab" label="finance" description="Estimate what it costs to run the next workshop." />
  </>
}
