import { describe, expect, it } from 'vitest'
import comments from '../../testfile/comments.json?raw'
import edges from '../../testfile/edges.json?raw'
import invalid from '../../testfile/invalid.json?raw'
import types from '../../testfile/types.json?raw'
import { parseJsonDocument } from './parse-json'

describe('parseJsonDocument', () => {
  it('parses comments and trailing commas', () => {
    expect(parseJsonDocument(comments)).toEqual({ name: 'gaze', flags: [true] })
    expect(parseJsonDocument('{ "a": 1, }')).toEqual({ a: 1 })
  })

  it('parses plain JSON the same way as JSON.parse', () => {
    expect(parseJsonDocument(types)).toEqual(JSON.parse(types))
    expect(parseJsonDocument(edges)).toEqual(JSON.parse(edges))
  })

  it('keeps edge-case values', () => {
    const document = parseJsonDocument(edges) as Record<string, unknown>
    expect(document['']).toBe('empty key')
    expect(document['a.b']).toBe('dotted key')
    expect(document.blank).toBe('')
    expect(document.long).toEqual(expect.any(String))
    expect((document.long as string).length).toBeGreaterThan(80)
    expect(document.greeting).toBe('café 👋')
    expect(document.quote).toBe('say "hi"')
    expect(document.zero).toBe(0)
    expect(document.negative).toBe(-2)
    expect(document.decimal).toBe(1.5)
  })

  it('rejects text that is not JSON', () => {
    expect(() => parseJsonDocument('{ a: 1 }')).toThrow('Invalid JSON')
    expect(() => parseJsonDocument("{ 'a': 1 }")).toThrow('Invalid JSON')
    expect(() => parseJsonDocument('')).toThrow('Invalid JSON')
    expect(() => parseJsonDocument(invalid)).toThrow('Invalid JSON')
  })
})
