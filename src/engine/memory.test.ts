import { expect, it } from 'vitest'
import { highlight, memoryKinds, memorySeed, searchMemory } from './memory'
import type { MemoryDoc } from './memory'

it('ranks title over body, requires every term, and is accent and case insensitive', () => {
  const docs: MemoryDoc[] = [
    { id: 'body', title: 'The club', kind: 'Program decisions', provenance: 'synthetic', text: 'Cañada workshop' },
    { id: 'title', title: 'Cañada', kind: 'Workshop materials', provenance: 'synthetic', text: 'Campus notes' },
  ]
  expect(searchMemory(docs, 'CANADA work')).toEqual([docs[1], docs[0]])
  expect(searchMemory(docs, 'Canada notes')).toEqual([docs[1]])
  expect(searchMemory(docs, '   ')).toEqual(docs)
  expect(searchMemory(docs, 'unrelated')).toEqual([])
  expect(new Set(memorySeed.map(({ kind }) => kind))).toEqual(new Set(memoryKinds))
})
it('highlights only matching words and preserves original punctuation and accents', () => {
  const spans = highlight('Try Cañada, workshop.', 'canad SHOP')
  expect(spans.map(({ text }) => text).join('')).toBe('Try Cañada, workshop.')
  expect(spans.filter(({ hit }) => hit).map(({ text }) => text)).toEqual(['Cañada'])
})
