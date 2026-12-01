import { describe, expect, it } from 'vitest'
import { diagramPath, octilinear } from './diagram'

describe('route drawing', () => {
  it('converts arbitrary station positions to straight and diagonal segments', () => {
    expect(octilinear([[0, 0], [48, 16], [48, 16], [48, 80]])).toEqual([[0, 0], [32, 0], [48, 16], [48, 80]])
    expect(octilinear([[48, 80], [32, 16]])).toEqual([[48, 80], [48, 32], [32, 16]])
  })
  it('fillets corners and handles an absent or single station', () => {
    expect(diagramPath([[0, 0], [64, 0], [64, 64]], 8)).toBe('M0 0L56 0Q64 0 64 8L64 64')
    expect(diagramPath([])).toBe('')
    expect(diagramPath([[8, 8]])).toBe('M8 8')
  })
})
