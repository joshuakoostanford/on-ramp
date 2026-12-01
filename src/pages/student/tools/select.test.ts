import { describe, expect, it } from 'vitest'
import { toolById } from '../../../data/tools'
import { selectTool, studioHtml } from './select'

describe('tool deep links', () => {
  it('shows the requested tool, keeps the route pick otherwise, and reports unknown ids', () => {
    expect(selectTool(null, studioHtml)).toMatchObject({ tool: studioHtml, fromSearch: false })
    expect(selectTool('lovable', studioHtml)).toMatchObject({ tool: toolById('lovable'), fromSearch: true, found: true })
    expect(selectTool('Lovable', studioHtml).tool.id).toBe('lovable')
    expect(selectTool('studio-html', studioHtml)).toMatchObject({ tool: studioHtml, fromSearch: false })
    expect(selectTool('nope', studioHtml)).toMatchObject({ tool: studioHtml, found: false, fromSearch: false })
  })
})
