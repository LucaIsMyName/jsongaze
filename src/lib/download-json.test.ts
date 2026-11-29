import { describe, expect, it } from 'vitest'
import { jsonDownloadName, jsonDownloadText } from './download-json'

const document = { name: 'gaze', flags: [true] }

describe('jsonDownloadText', () => {
  it('indents parsed JSON', () => {
    expect(jsonDownloadText(document, 'parsed')).toBe(JSON.stringify(document, null, 2))
  })

  it('writes stringified JSON on one line', () => {
    expect(jsonDownloadText(document, 'stringified')).toBe(JSON.stringify(document))
    expect(jsonDownloadText(document, 'stringified')).not.toContain('\n')
  })
})

describe('jsonDownloadName', () => {
  it('replaces the extension with .json', () => {
    expect(jsonDownloadName('comments.jsonc')).toBe('comments.json')
    expect(jsonDownloadName('wide.json')).toBe('wide.json')
  })

  it('uses document.json when there is no name', () => {
    expect(jsonDownloadName(undefined)).toBe('document.json')
    expect(jsonDownloadName('')).toBe('document.json')
  })
})
