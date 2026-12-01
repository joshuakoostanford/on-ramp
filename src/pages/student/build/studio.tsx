import type { ReactNode } from 'react'
import type { AppState } from '../../../state/store'
import { useOnRamp } from '../../../state/store'
import { projectStudio } from '../../../state/slices/student'
import { Prov } from '../../../ui/Prov'
import './studio.css'

export function useProjectStation() {
  const student = useOnRamp((state) => state.student)
  return { student, studio: projectStudio(student) }
}

export function StudioHeading({ line, title, children, synthetic = false }: { line?: string; title: string; children?: ReactNode; synthetic?: boolean }) {
  return <header className="studio-heading">
    {(line || synthetic) && <div className="mono studio-kicker">{line}{synthetic && <Prov kind="synthetic" />}</div>}
    <h2>{title}</h2>
    {children}
  </header>
}

export function StudioPanel({ id, title, cue, children, dark = false }: { id?: string; title: string; cue?: ReactNode; children: ReactNode; dark?: boolean }) {
  return <section className={`studio-panel${dark ? ' studio-panel-dark' : ''}`} aria-label={title} id={id}>
    <header className="studio-panel-head"><h3>{title}</h3>{cue && <div className="mono">{cue}</div>}</header>
    {children}
  </section>
}

export function downloadHtml(html: string, name: string) {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = (name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^[-]+|[-]+$/g, '') || 'on-ramp-project') + '.html'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function projectPayload(student: AppState['student']) {
  return { studentId: student.profile.id, campusId: student.profile.campusId, projectId: student.project.id, provenance: student.project.provenance ?? null }
}
