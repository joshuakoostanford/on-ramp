import { RouteShell } from '../RouteShell'
import { SignBand } from '../../ui/SignBand'

export default function CampusPage() {
  return <>
    <SignBand code="C" title="Campus Studio" />
    <RouteShell title="Campus Studio" label="campus" description="Plan a workshop and leave a playbook for the next lead." />
  </>
}
