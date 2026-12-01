import { Button } from '../ui/Button'

export function RouteShell({ title, label, description, nested = false }: { title: string; label: string; description: string; nested?: boolean }) {
  const Frame = nested ? 'section' : 'main'
  const Heading = nested ? 'h2' : 'h1'
  return (
    <Frame id={nested ? undefined : 'main-content'} className="shell-content">
      <p className="mono">{label} / On-Ramp</p>
      <Heading className="reveal-line" key={title}><span>{title}</span></Heading>
      <p>{description}</p>
      <Button to="/" variant="quiet">← Back to On-Ramp</Button>
    </Frame>
  )
}
