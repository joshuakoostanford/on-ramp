import { RouteShell } from '../RouteShell'
import { SignBand } from '../../ui/SignBand'

export default function ObservatoryPage() {
  return <>
    <SignBand code="O" title="Impact Observatory" />
    <RouteShell title="Impact Observatory" label="observatory" description="Follow what students do after a workshop." />
  </>
}
