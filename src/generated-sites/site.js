(() => {
  const data = JSON.parse(document.getElementById('site-data').textContent)
  const rows = document.querySelector('.rows')
  const result = document.getElementById('result')
  const empty = document.querySelector('.empty')
  const status = document.getElementById('status')
  const filters = document.getElementById('filters')
  const joined = new Set()
  let groups = [...data.groups]
  let sequence = 0

  const element = (tag, text, style) => {
    const node = document.createElement(tag)
    if (text) node.textContent = text
    if (style) node.className = style
    return node
  }
  const provenance = (kind) => element('span', kind, 'tag')
  const minutes = (time) => {
    const [hours, mins] = time.split(':').map(Number)
    return hours * 60 + mins
  }
  const timeLabel = (time) => {
    const hour = Number(time.slice(0, 2))
    return (hour % 12 || 12) + ':' + time.slice(3) + (hour < 12 ? ' AM' : ' PM')
  }
  // Night sessions use a morning cutover so early-AM starts can follow a late shift.
  const nightTime = (time) => {
    const value = minutes(time)
    return value < 360 ? value + 1440 : value
  }
  const field = (name) => filters.elements.namedItem(name)?.value ?? ''
  function draw() {
    rows.replaceChildren()
    let visible = groups
    const available = field('shift')
    const matches = (group) => !available || nightTime(group.start) >= nightTime(available)
    if (data.matching) {
      visible = groups.filter((group) => ['subject', 'campus', 'format'].every((key) => !field(key) || group[key] === field(key)) && matches(group))
      if (available) visible.sort((a, b) => nightTime(a.start) - nightTime(b.start))
    } else if (field('category')) {
      visible = groups.filter((entry) => entry.category === field('category'))
    }
    if (field('mine')) visible = visible.filter(({ id }) => joined.has(id))
    for (const entry of visible) {
      const row = element('li', '', 'row')
      const stamp = element('p', data.matching ? timeLabel(entry.start) : entry.category, 'stamp')
      if (data.matching) stamp.append(provenance('synthetic'))
      const details = element('div')
      const name = element('h3', entry.title)
      if (data.matching && available) name.append(element('span', 'Fits shift', 'micro match-label'))
      details.append(name, element('p', data.matching ? entry.subject + ' / ' + entry.campus + ' / ' + entry.format : entry.detail, 'detail'))
      const active = joined.has(entry.id)
      const button = element('button', active ? data.labels.remove : data.labels.add, 'action secondary')
      button.type = 'button'
      button.setAttribute('aria-pressed', String(active))
      button.setAttribute('aria-label', button.textContent + ' ' + entry.title)
      button.dataset.item = entry.id
      button.addEventListener('click', () => {
        if (active) joined.delete(entry.id)
        else joined.add(entry.id)
        status.textContent = (active ? data.labels.removed : data.labels.added) + ' ' + entry.title
        draw()
        const next = [...rows.querySelectorAll('button')].find((item) => item.dataset.item === entry.id)
        const focus = next ?? filters.elements.namedItem('mine')
        focus?.focus()
      })
      row.append(stamp, details, button)
      rows.append(row)
    }
    result.replaceChildren(document.createTextNode(visible.length + ' ' + data.labels.item + ' '), provenance(data.matching ? 'synthetic' : 'illustrative'))
    empty.hidden = visible.length !== 0
  }
  filters.addEventListener('input', draw)
  filters.addEventListener('submit', (event) => event.preventDefault())
  if (data.matching) {
    const dialog = document.querySelector('dialog')
    const create = dialog.querySelector('form')
    document.getElementById('new-group').addEventListener('click', () => dialog.showModal())
    document.getElementById('cancel-group').addEventListener('click', () => dialog.close())
    create.addEventListener('submit', (event) => {
      event.preventDefault()
      const values = Object.fromEntries(new FormData(create))
      const title = values.title.trim()
      if (!title) return
      const group = { ...values, title, id: 'created-' + (++sequence) }
      groups.push(group)
      joined.add(group.id)
      filters.reset()
      draw()
      dialog.close()
      create.reset()
      status.textContent = 'Created ' + title + '. You joined this group.'
    })
  }
  draw()
})()
