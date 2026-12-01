import { Link } from 'react-router-dom'

export const workspaces = [
  { slug: 'student', short: 'Student', title: 'Student Studio' },
  { slug: 'campus', short: 'Campus', title: 'Campus Studio' },
  { slug: 'mission', short: 'Mission', title: 'NGF Mission Control' },
  { slug: 'observatory', short: 'Impact', title: 'Impact Observatory' },
  { slug: 'finance', short: 'Finance', title: 'Financial Sustainability Lab' },
  { slug: 'simulator', short: 'Simulator', title: 'Continuity Simulator' },
] as const

export function BrandLink() {
  return <Link className="imprint" to="/" aria-label="On-Ramp home">
    <svg aria-hidden="true" viewBox="0 0 40 31" fill="none">
      <path d="M0 25h9c5 0 7-1 11-5L33 6h7M0 16h7c5 0 7-1 11-5L28 1M13 30h5c4 0 7-1 11-5l11-12" stroke="currentColor" strokeWidth="4.8" />
    </svg>
    On-Ramp
  </Link>
}
