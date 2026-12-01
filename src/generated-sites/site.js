(() => {
  const data = JSON.parse(document.getElementById('site-data').textContent)
  const kind = data.template
  const rows = document.querySelector('.rows')
  const result = document.getElementById('result')
  const empty = document.querySelector('.empty')
  const status = document.getElementById('status')
  const summary = document.getElementById('summary')
  const filters = document.getElementById('filters')
  const picked = new Map()
  const entries = [...data.entries]
  let sequence = 0

  const element = (tag, text, style) => {
    const node = document.createElement(tag)
    if (text) node.textContent = text
    if (style) node.className = style
    return node
  }
  const tag = (text) => element('span', text, 'tag')
  const field = (name) => filters.elements.namedItem(name)?.value ?? ''
  const count = (entry) => picked.get(entry.id) ?? 0
  const end = (session) => clock(sessionEnd(session))

  function visibleEntries() {
    let list = entries
    if (kind === 'matching') {
      const filter = { subject: field('subject'), campus: field('campus'), format: field('format'), shift: field('shift'), within: Number(field('within') || 4) }
      list = entries.filter((group) => fitsGroup(group, filter))
      if (filter.shift) list = [...list].sort((a, b) => waitAfter(a.start, filter.shift) - waitAfter(b.start, filter.shift))
    } else if (kind === 'event') {
      list = [...entries].sort((a, b) => (a.legacy ? 1440 : toMinutes(a.start)) - (b.legacy ? 1440 : toMinutes(b.start)))
    } else {
      if (field('category')) list = list.filter((entry) => entry.category === field('category'))
      if (kind === 'directory' && field('open')) list = list.filter((entry) => !entry.legacy && isOpen(entry, field('open')))
    }
    return field('mine') ? list.filter((entry) => count(entry) > 0) : list
  }

  function describe(entry) {
    if (entry.legacy) {
      const unlisted = { directory: 'Hours not listed', event: 'Time not listed', storefront: 'Price not listed' }[kind]
      return { stamp: entry.category, title: entry.title, detail: entry.detail, note: unlisted }
    }
    if (kind === 'matching') {
      const shift = field('shift')
      return { stamp: timeLabel(entry.start), title: entry.title, detail: entry.subject + ' / ' + (entry.campus === 'Any campus' ? 'Open to any campus' : entry.campus) + ' / ' + entry.format,
        note: shift ? waitLabel(waitAfter(entry.start, shift)) : '' }
    }
    if (kind === 'directory') {
      return { stamp: entry.category, title: entry.title, detail: entry.detail, note: entry.where + ' / ' + timeLabel(entry.open) + ' to ' + timeLabel(entry.close) }
    }
    if (kind === 'event') {
      const left = entry.seats - count(entry)
      const clash = entries.find((other) => count(other) && !other.legacy && overlaps(entry, other))
      return { stamp: timeLabel(entry.start) + ' to ' + end(entry), title: entry.title, detail: 'Bring: ' + entry.bring,
        note: (left ? left + ' of ' + entry.seats + ' seats open' : 'Full') + (clash && !count(entry) ? ' / Overlaps ' + clash.title : ''), full: !left && !count(entry) }
    }
    const left = entry.stock - count(entry)
    return { stamp: money(entry.price), title: entry.title, detail: entry.detail,
      note: entry.stock ? (count(entry) ? count(entry) + ' in basket / ' : '') + left + ' left' : 'Out of stock', full: !left }
  }

  function toggle(entry) {
    const before = count(entry)
    let message
    if (kind === 'storefront') {
      if (!entry.legacy && before >= entry.stock) return
      picked.set(entry.id, before + 1)
      message = data.labels.added + ' ' + entry.title + '. ' + (before + 1) + ' in basket.'
    } else if (before) {
      picked.delete(entry.id)
      message = data.labels.removed + ' ' + entry.title
    } else {
      const clash = kind === 'event' && !entry.legacy && entries.find((other) => count(other) && !other.legacy && overlaps(entry, other))
      picked.set(entry.id, 1)
      message = data.labels.added + ' ' + entry.title + (clash ? '. It overlaps ' + clash.title + '.' : '')
    }
    status.textContent = message
    draw(entry.id)
  }
  function removeOne(entry) {
    const next = count(entry) - 1
    if (next > 0) picked.set(entry.id, next)
    else picked.delete(entry.id)
    status.textContent = data.labels.removed + ' one ' + entry.title
    draw(entry.id)
  }

  function drawSummary() {
    const chosen = entries.filter((entry) => count(entry))
    summary.hidden = !chosen.length
    if (!chosen.length) return summary.replaceChildren()
    if (kind === 'storefront') {
      const items = chosen.reduce((total, entry) => total + count(entry), 0)
      const priced = chosen.filter((entry) => !entry.legacy)
      const cost = priced.reduce((total, entry) => total + count(entry) * entry.price, 0)
      const unpriced = chosen.length - priced.length
      summary.replaceChildren(document.createTextNode('Basket / ' + items + (items === 1 ? ' item' : ' items') + (priced.length ? ' / ' + money(cost) : '') + (unpriced ? ' / ' + unpriced + ' without a listed price' : '') + ' '), tag('illustrative'))
    } else if (kind === 'event') {
      const sorted = [...chosen].sort((a, b) => (a.legacy ? 1440 : toMinutes(a.start)) - (b.legacy ? 1440 : toMinutes(b.start)))
      summary.textContent = 'Your evening / ' + sorted.map((entry) => (entry.legacy ? '' : timeLabel(entry.start) + ' ') + entry.title).join(' / ')
    } else if (kind === 'directory') {
      summary.textContent = 'Your list / ' + chosen.map((entry) => entry.title + (entry.where ? ', ' + entry.where : '')).join(' / ')
    } else {
      summary.textContent = 'Joined / ' + chosen.map((entry) => entry.title + ' at ' + timeLabel(entry.start)).join(' / ')
    }
    const checkout = document.getElementById('checkout')
    if (checkout) checkout.disabled = !chosen.length
  }

  function draw(focusId) {
    rows.replaceChildren()
    const visible = visibleEntries()
    for (const entry of visible) {
      const view = describe(entry)
      const row = element('li', '', 'row' + (count(entry) ? ' chosen' : ''))
      row.dataset.item = entry.id
      const stamp = element('p', view.stamp, 'stamp')
      if (kind !== 'matching') stamp.append(tag('illustrative'))
      else if (entry.id.startsWith('created-')) stamp.append(tag('Your group'))
      const details = element('div')
      details.append(element('h3', view.title), element('p', view.detail, 'detail'))
      if (view.note) details.append(element('p', view.note, 'note micro'))
      const actions = element('div', '', 'row-actions')
      const active = count(entry) > 0
      const button = element('button', kind === 'storefront' ? data.labels.add : active ? data.labels.remove : view.full ? 'Full' : data.labels.add, 'action' + (active && kind !== 'storefront' ? ' secondary' : ''))
      button.type = 'button'
      button.disabled = Boolean(view.full)
      if (kind !== 'storefront') button.setAttribute('aria-pressed', String(active))
      button.setAttribute('aria-label', button.textContent + ' ' + entry.title)
      button.dataset.item = entry.id
      button.addEventListener('click', () => toggle(entry))
      actions.append(button)
      if (kind === 'storefront' && active) {
        const less = element('button', data.labels.remove, 'action secondary')
        less.type = 'button'
        less.setAttribute('aria-label', 'Remove one ' + entry.title)
        less.addEventListener('click', () => removeOne(entry))
        actions.append(less)
      }
      row.append(stamp, details, actions)
      rows.append(row)
    }
    const shift = kind === 'matching' && field('shift')
    if (kind === 'matching') {
      const angle = (shift ? toMinutes(shift) : 0) / 4
      document.querySelector('.night-clock').style.visibility = shift ? 'visible' : 'hidden'
      for (const id of ['clock-hand','clock-window']) document.getElementById(id).style.transform = `rotate(${angle}deg)`
      document.querySelector('.clock-arc').setAttribute('stroke-dasharray', Number(field('within')) * 60 + ' 1440')
      const active = ['subject','campus','format','mine'].filter(name => field(name)).length
      document.getElementById('filter-count').textContent = active ? ` · ${active}` : ''
    }
    result.replaceChildren(document.createTextNode(visible.length + ' ' + data.labels.item + (shift ? ' start within ' + field('within') + ' h of ' + timeLabel(shift) : '') + ' '))
    empty.hidden = visible.length !== 0
    drawSummary()
    if (focusId) {
      const next = rows.querySelector('[data-item="' + focusId + '"] button:not([disabled])')
      ;(next ?? filters.querySelector('summary') ?? filters.elements.namedItem('mine'))?.focus()
    }
  }
  filters.addEventListener('input', () => draw())
  filters.addEventListener('submit', (event) => event.preventDefault())
  const checkout = document.getElementById('checkout')
  checkout?.addEventListener('click', () => {
    const chosen = entries.filter((entry) => count(entry))
    const cost = chosen.filter((entry) => !entry.legacy).reduce((total, entry) => total + count(entry) * entry.price, 0)
    status.textContent = 'Pickup request saved on this device' + (cost ? ': ' + money(cost) : '') + '. Nothing was sent.'
  })
  if (kind === 'matching') {
    const dialog = document.querySelector('dialog')
    const create = dialog.querySelector('form')
    const opener = document.getElementById('new-group')
    opener.addEventListener('click', () => dialog.showModal())
    document.getElementById('cancel-group').addEventListener('click', () => { dialog.close(); opener.focus() })
    create.addEventListener('submit', (event) => {
      event.preventDefault()
      const values = Object.fromEntries(new FormData(create))
      const title = String(values.title).trim()
      if (!title) return
      const group = { ...values, title, id: 'created-' + (++sequence) }
      entries.push(group)
      picked.set(group.id, 1)
      const fits = fitsGroup(group, { subject: field('subject'), campus: field('campus'), format: field('format'), shift: field('shift'), within: Number(field('within') || 4) })
      if (!fits) {
        filters.reset()
        filters.elements.namedItem('shift').value = ''
      }
      dialog.close()
      create.reset()
      draw(group.id)
      status.textContent = 'Created ' + title + '. You joined this group.' + (fits ? '' : ' Filters cleared to show it.')
    })
  }
  draw()
})()
