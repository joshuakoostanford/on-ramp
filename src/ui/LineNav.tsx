import { BrandLink } from './Workspaces'
import { IndexMenu } from './IndexMenu'

export function LineNav() {
  return <header className="line-nav">
    <BrandLink/>
    <div className="line-actions"><IndexMenu/></div>
  </header>
}
