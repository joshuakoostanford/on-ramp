export type SearchItem = { id: string; title: string; category: string; to: string; detail?: string; keywords?: string }

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

export function searchItems<T extends SearchItem>(items: T[], query: string): T[] {
  const phrase = normalize(query)
  if (!phrase) return items.filter(({ category }) => category === 'Station')

  const words = phrase.split(' ')
  return items.map((item) => {
    const title = normalize(item.title)
    const full = normalize([item.title, item.category, item.detail, item.keywords].join(' '))
    const rank = !words.every((word) => full.includes(word)) ? -1 :
      title === phrase ? 4 : title.startsWith(phrase) ? 3 : title.includes(phrase) ? 2 : 1
    return { item, rank }
  }).filter(({ rank }) => rank > 0).sort((a, b) => b.rank - a.rank).map(({ item }) => item)
}
