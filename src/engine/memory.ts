export const memoryKinds = ['Workshop materials', 'Outreach strategies', 'Student blockers', 'Facilitator notes', 'Program decisions', 'Relationship history'] as const
export type MemoryDoc = { id: string; title: string; text: string; kind: typeof memoryKinds[number]; provenance: 'documented' | 'synthetic' }
const words = (value: string) => value.match(/[\p{L}\p{N}]+/gu) ?? []
const normalize = (value: string) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const queryTerms = (query: string) => [...new Set(words(normalize(query)))]
const match = (token: string, term: string) => token.startsWith(term)

export function searchMemory(docs: MemoryDoc[], query: string) {
  const terms = queryTerms(query)
  if (!terms.length) return docs
  return docs.map((doc) => {
    const [title, kind, body] = [doc.title, doc.kind, doc.text].map((field) => words(normalize(field)))
    const score = terms.map((term) =>
      (title.some((token) => match(token, term)) ? 8 : 0) +
      (kind.some((token) => match(token, term)) ? 3 : 0) +
      (body.some((token) => match(token, term)) ? 1 : 0))
    return { doc, score: score.every(Boolean) ? score.reduce((sum, value) => sum + value, 0) : 0 }
  }).filter(({ score }) => score > 0).sort((a, b) => b.score - a.score || a.doc.title.localeCompare(b.doc.title)).map(({ doc }) => doc)
}

export function highlight(text: string, query: string) {
  const terms = queryTerms(query)
  return text.split(/([\p{L}\p{N}]+)/gu).map((part, index) => ({
    text: part, hit: index % 2 === 1 && terms.some((term) => match(normalize(part), term)),
  }))
}

export const memorySeed: MemoryDoc[] = [
  { id: 'menlo-workshop', title: 'Menlo: International Business Club', kind: 'Facilitator notes', provenance: 'documented',
    text: 'Crystal Romero hosted NGF at the International Business Club. The midterm identifies it as NGF’s first workshop of 2026.' },
  { id: 'foothill-return', title: 'Foothill: Return invitation', kind: 'Relationship history', provenance: 'documented',
    text: 'Weng Han Fong hosted NGF at the Startup Club. Foothill invited NGF back for a second year.' },
  { id: 'lovable', title: 'Lovable: Technology partnership', kind: 'Relationship history', provenance: 'documented',
    text: 'The midterm lists Lovable as a technology partner. No future contribution is assumed here.' },
  { id: 'alvin-plan', title: 'Alvin: Workshop on the plan', kind: 'Program decisions', provenance: 'documented',
    text: 'The midterm lists an Alvin College workshop planned for Nov 3. The record does not establish that the workshop happened.' },
  { id: 'prototype-run-sheet', title: 'First prototype run sheet', kind: 'Workshop materials', provenance: 'synthetic',
    text: 'Start with a problem somebody in the room actually has. Sketch the first interaction on paper. Ask a peer to try it before choosing a tool.' },
  { id: 'club-introduction', title: 'Ask through a campus club', kind: 'Outreach strategies', provenance: 'synthetic',
    text: 'Ask a club lead what their members already want to build. Confirm a room, an accessible time, and a backup facilitator before announcing a workshop.' },
  { id: 'no-credits', title: 'Prototype without credits', kind: 'Student blockers', provenance: 'synthetic',
    text: 'Use a paper sketch or Google Forms to test the first interaction while AI credits are unavailable. Keep the no-credit version in the shared handoff.' },
  { id: 'facilitator-handoff', title: 'Leave a handoff after the room clears', kind: 'Facilitator notes', provenance: 'synthetic',
    text: 'Record where students got stuck, who can reopen the room, and what the next volunteer should try. Leave participant information out of the shared version.' },
]
