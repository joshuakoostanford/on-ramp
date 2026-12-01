import { Button } from '../ui/Button'

export function RouteShell({ title, label, description }: { title: string; label: string; description: string }) {
  return (
    <main id="main-content" className="shell-content">
      <p className="mono">{label} / On-Ramp</p>
      <h1>{title}</h1>
      <p>{description}</p>
      <Button to="/" variant="quiet">← Back to On-Ramp</Button>
    </main>
  )
}
