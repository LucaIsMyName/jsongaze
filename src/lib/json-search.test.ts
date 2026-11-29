import { describe, expect, it } from 'vitest'
import searchFile from '../../testfile/search.json?raw'
import { parseJsonDocument } from './parse-json'
import { childPath, pointerPrefixes, previewValue, searchJson } from './json-search'

const document = parseJsonDocument(searchFile)

describe('searchJson', () => {
  it('matches nothing for an empty query', () => {
    const result = searchJson(document, '   ', 'both', [])
    expect(result.matchCount).toBe(0)
    expect(result.pathsToOpen).toEqual([])
  })

  it('searches keys, values, or both', () => {
    expect(Object.keys(searchJson(document, 'apple', 'key', []).matchPaths).sort()).toEqual(['/apple'])
    expect(Object.keys(searchJson(document, 'apple', 'value', []).matchPaths).sort()).toEqual([
      '/items/0/name',
      '/label',
    ])
    expect(Object.keys(searchJson(document, 'apple', 'both', []).matchPaths).sort()).toEqual([
      '/apple',
      '/items/0/name',
      '/label',
    ])
  })

  it('limits value matches to the selected types', () => {
    expect(Object.keys(searchJson(document, '12', 'value', ['number']).matchPaths)).toEqual(['/dozen'])
    expect(Object.keys(searchJson(document, '12', 'value', ['string']).matchPaths)).toEqual(['/title'])
  })

  it('matches without caring about case', () => {
    expect(searchJson(document, 'apple', 'value', []).matchValueAtPath['/label']).toBe(true)
  })

  it('records array indexes and the ancestor paths to open', () => {
    const result = searchJson(document, 'apple', 'value', [])
    expect(result.matchPaths['/items/0/name']).toBe(true)
    expect(result.pathsToOpen).toEqual(expect.arrayContaining(['', '/items', '/items/0', '/items/0/name']))
  })

  it('matches a branch by its preview', () => {
    expect(previewValue((document as { pair: unknown }).pair)).toBe('2 keys')
    expect(searchJson(document, '2 keys', 'value', ['object']).matchPaths['/pair']).toBe(true)
  })

  it('keeps the full string so a match past the first 80 characters counts', () => {
    const long = `${'a'.repeat(80)}needle`
    expect(previewValue(long)).toBe(JSON.stringify(long))
    expect(searchJson({ long }, 'needle', 'value', []).matchValueAtPath['/long']).toBe(true)
  })

  it('keeps dotted, slashed, and empty keys as one pointer segment', () => {
    expect(childPath('', 'a.b')).toBe('/a.b')
    expect(childPath('', 'a/b')).toBe('/a~1b')
    expect(childPath('', 'a~b')).toBe('/a~0b')
    expect(childPath('', '')).toBe('/')
    expect(pointerPrefixes('/items/0/name')).toEqual(['', '/items', '/items/0', '/items/0/name'])
    expect(pointerPrefixes('/a.b')).toEqual(['', '/a.b'])
    expect(pointerPrefixes('/')).toEqual(['', '/'])

    const dotted = { 'a.b': 'dotted', a: { b: 'nested' } }
    const dottedHit = searchJson(dotted, 'dotted', 'value', [])
    expect(dottedHit.matchValueAtPath['/a.b']).toBe(true)
    expect(dottedHit.pathsToOpen).toEqual(['', '/a.b'])
    expect(searchJson(dotted, 'nested', 'value', []).matchValueAtPath['/a/b']).toBe(true)
  })
})
