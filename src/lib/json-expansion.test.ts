import { describe, expect, it } from 'vitest'
import { addOpenUnder, collectBranchPaths, isPathOpen, removeOpenUnder } from './json-expansion'

describe('json expansion', () => {
  it('opens descendants from a marker unless a closer path is closed', () => {
    expect(isPathOpen('', {}, [])).toBe(true)
    expect(isPathOpen('/a', { '': true }, [])).toBe(false)
    expect(isPathOpen('/a', { '': true, '/a': true }, [])).toBe(true)
    expect(isPathOpen('/a', { '': true }, [''])).toBe(true)
    expect(isPathOpen('/a/b', { '': true, '/a': false }, [''])).toBe(false)
    expect(isPathOpen('/c', { '': true, '/a': false }, [''])).toBe(true)
  })

  it('keeps one marker for a wide subtree', () => {
    expect(addOpenUnder([], '/a')).toEqual(['/a'])
    expect(addOpenUnder([''], '/a')).toEqual([''])
    expect(addOpenUnder(['/a/b'], '/a')).toEqual(['/a'])
    expect(removeOpenUnder(['', '/a', '/a/b'], '/a')).toEqual([''])
  })

  it('stops listing branches past the limit', () => {
    const wide = Array.from({ length: 10 }, () => ({ n: 1 }))
    expect(collectBranchPaths({ flags: [true] })).toEqual(['', '/flags'])
    expect(collectBranchPaths(wide, '', 5)).toBeNull()
  })
})
