import { describe, expect, it } from 'vitest'
import { buildChildLayout, displayPreview, rowWindow, scrollOffsetOfPath } from './visible-rows'

const heights = { leaf: 10, branch: 20 }

function items(count: number) {
  return Array.from({ length: count }, (_, index) => ({ n: index }))
}

describe('visible rows', () => {
  it('keeps short previews and caps long ones', () => {
    expect(displayPreview('"hello"')).toBe('"hello"')
    expect(displayPreview('a'.repeat(2001))).toBe(`${'a'.repeat(2000)}…`)
  })

  it('windows a wide collapsed array in constant stride', () => {
    const layout = buildChildLayout(Array.from({ length: 5000 }, (_, index) => index), '', { '': true }, [], null, {
      leaf: 24,
      branch: 29,
    })
    expect(layout.mode).toBe('window')
    expect(layout.stride).toBe(24)
    expect(layout.count).toBe(5000)

    const visible = rowWindow(layout, 2400, 240, 0)
    expect(visible.from).toBe(100)
    expect(visible.to).toBe(110)
    expect(visible.top).toBe(2400)
    expect(visible.bottom).toBe((5000 - 110) * 24)

    const overscanned = rowWindow(layout, 2400, 240, 2)
    expect(overscanned.from).toBe(98)
    expect(overscanned.to).toBe(112)
  })

  it('gives an expanded child in the middle a taller slot', () => {
    const layout = buildChildLayout(items(300), '', { '': true, '/10': true }, [], null, heights)
    expect(layout.stride).toBe(0)
    expect(layout.prefix?.[10]).toBe(10 * 20)
    expect((layout.prefix?.[11] ?? 0) - (layout.prefix?.[10] ?? 0)).toBe(30)

    const visible = rowWindow(layout, 200, 30, 0)
    expect(visible.from).toBe(10)
    expect(visible.to).toBe(11)
  })

  it('packs matches-only children and can scroll to one', () => {
    const filter = {
      matchPaths: { '/2/n': true as const },
      matchVisiblePaths: { '': true as const, '/2': true as const, '/2/n': true as const },
    }
    const value = items(300)
    const layout = buildChildLayout(value, '', { '': true, '/2': true }, [], filter, heights)
    expect(layout.mode).toBe('all')
    expect(layout.indexes).toEqual([2])

    expect(scrollOffsetOfPath(value, '/10/n', { '': true, '/10': true }, [], null, heights)).toBe(240)
    expect(scrollOffsetOfPath(value, '/2/n', { '': true, '/2': true }, [], filter, heights)).toBe(40)
    expect(scrollOffsetOfPath(value, '/2/n', { '': true }, [''], null, heights)).toBe(100)
    expect(scrollOffsetOfPath({ 'a/b': 1 }, '/a~1b', { '': true }, [], null, heights)).toBe(20)
  })
})
