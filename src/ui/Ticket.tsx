import type { ReactNode } from 'react'

export function Ticket({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return <article className="print-ticket"><header><p className="mono">On-Ramp / Ticket {number}</p><h2>{title}</h2></header>{children}</article>
}

export function Timetable({ caption, headings, rows }: { caption: string; headings: string[]; rows: ReactNode[][] }) {
  return <table className="print-timetable"><caption>{caption}</caption>
    <thead><tr>{headings.map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
    <tbody>{rows.map((row, index) => <tr key={index}>{row.map((entry, cell) => <td key={cell}>{entry}</td>)}</tr>)}</tbody>
  </table>
}
