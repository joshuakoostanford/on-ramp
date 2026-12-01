import { RouteShell } from '../RouteShell'
import { SignBand } from '../../ui/SignBand'

export default function MissionPage() {
  return <>
    <SignBand code="M" title="NGF Mission Control" />
    <RouteShell title="NGF Mission Control" label="mission" description="See where NGF works and what it would take to reach another campus." />
  </>
}
