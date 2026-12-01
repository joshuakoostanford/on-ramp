import { Navigate, NavLink, Route, Routes, useLocation, useParams } from 'react-router-dom'
import { useLayoutEffect } from 'react'
import { SignBand } from '../../ui/SignBand'
import { Composer } from './Composer'
import { Live } from './Live'
import { Cohort } from './Cohort'
import { SuccessionStudio } from './SuccessionStudio'
import { ReplicationStudio } from './ReplicationStudio'
import { ExportPreview } from './Exports'
import './campus.css'

const stops = [
  ['', 'Workshop composer'], ['live', 'Live workshop'], ['cohort', 'Cohort intelligence'],
  ['succession', 'Succession'], ['replication', 'Replication kit'],
]

function HandoverPreview() {
  const { id } = useParams()
  return <ExportPreview campusId={id} />
}

function ExpansionKitPreview() {
  const { id } = useParams()
  return <ExportPreview expansionId={id} />
}

export default function CampusPage() {
  const { pathname, search } = useLocation()
  const params = new URLSearchParams(search)
  const campus = params.get('campus')
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return <main className="campus-studio">
    <SignBand code="C" title="Campus Studio" subtitle="Host a workshop. Leave a program." />
    <nav className="campus-nav mono" aria-label="Campus Studio stops">
      {stops.map(([path, label]) => <NavLink key={path} end={!path} to={(path ? '/campus/' + path : '/campus') +
        (campus ? '?campus=' + encodeURIComponent(campus) : '')}>{label}</NavLink>)}
    </nav>
    <Routes>
      <Route index element={params.has('student') ? <Navigate replace to={'/campus/cohort' + search} /> : <Composer key={search} />} />
      <Route path="live" element={<Live />} />
      <Route path="cohort" element={<Cohort />} />
      <Route path="succession" element={<SuccessionStudio />} />
      <Route path="replication" element={<ReplicationStudio />} />
      <Route path="kit" element={<ExportPreview />} />
      <Route path="kit/expansion/:id" element={<ExpansionKitPreview />} />
      <Route path="handover/:id" element={<HandoverPreview />} />
      <Route path="*" element={<Composer />} />
    </Routes>
  </main>
}
