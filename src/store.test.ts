import { beforeEach, describe, expect, it, vi } from 'vitest'
import comments from '../testfile/comments.json?raw'
import invalid from '../testfile/invalid.json?raw'
import searchFile from '../testfile/search.json?raw'

let useViewer: typeof import('./store').useViewer

function jsonFile(name: string, text: string) {
  return new File([text], name, { type: 'application/json' })
}

function deleteSavedFile() {
  return new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase('jsongaze')
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
    request.onblocked = () => resolve()
  })
}

beforeEach(async () => {
  localStorage.clear()
  document.documentElement.classList.remove('dark')
  await deleteSavedFile()
  vi.resetModules()
  ;({ useViewer } = await import('./store'))
})

describe('viewer store', () => {
  it('replaces the document when the file is JSONC', async () => {
    await useViewer.getState().importJsonFile(jsonFile('comments.json', comments))
    const state = useViewer.getState()
    expect(state.error).toBeNull()
    expect(state.status).toBe('ready')
    expect(state.importedMeta?.displayName).toBe('comments.json')
    expect(state.document).toEqual({ name: 'gaze', flags: [true] })
  })

  it('keeps the current document when the file is invalid', async () => {
    await useViewer.getState().importJsonFile(jsonFile('comments.json', comments))
    await useViewer.getState().importJsonFile(jsonFile('invalid.json', invalid))
    const state = useViewer.getState()
    expect(state.error).toBe('Invalid JSON file.')
    expect(state.status).toBe('ready')
    expect(state.importedMeta?.displayName).toBe('comments.json')
    expect(state.document).toEqual({ name: 'gaze', flags: [true] })
  })

  it('keeps theme and syntax colors when search is cleared', () => {
    expect(useViewer.getState().theme).toBe('light')
    expect(useViewer.getState().syntaxHighlight).toBe(true)

    useViewer.getState().setTheme('dark')
    useViewer.getState().setSyntaxHighlight(false)
    useViewer.getState().clearSearch()

    expect(useViewer.getState().theme).toBe('dark')
    expect(useViewer.getState().syntaxHighlight).toBe(false)
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(JSON.parse(localStorage.getItem('jsongaze') ?? '{}')).toMatchObject({
      theme: 'dark',
      syntaxHighlight: false,
    })
  })

  it('opens every branch and then leaves only the root open', async () => {
    await useViewer.getState().importJsonFile(jsonFile('comments.json', comments))

    useViewer.getState().expandAll()
    expect(useViewer.getState().expanded).toEqual({ '': true, '/flags': true })

    useViewer.getState().collapseAll()
    expect(useViewer.getState().expanded).toEqual({ '': true, '/flags': false })
  })

  it('opens ancestor paths for a search hit', async () => {
    await useViewer.getState().importJsonFile(jsonFile('search.json', searchFile))
    useViewer.getState().runSearch('apple', 'value', [])
    const { expanded, matchPaths } = useViewer.getState()
    expect(matchPaths['/items/0/name']).toBe(true)
    expect(expanded['']).toBe(true)
    expect(expanded['/items']).toBe(true)
    expect(expanded['/items/0']).toBe(true)
    expect(useViewer.getState().matchList).toEqual(['/label', '/items/0/name'])
    expect(useViewer.getState().matchIndex).toBe(0)
  })

  it('steps through matches and wraps', async () => {
    await useViewer.getState().importJsonFile(jsonFile('search.json', searchFile))
    useViewer.getState().runSearch('apple', 'value', [])
    useViewer.getState().setOpen('/items', false)

    useViewer.getState().nextMatch()
    expect(useViewer.getState().matchIndex).toBe(1)
    expect(useViewer.getState().expanded['/items']).toBe(true)
    expect(useViewer.getState().matchList[useViewer.getState().matchIndex]).toBe('/items/0/name')

    useViewer.getState().nextMatch()
    expect(useViewer.getState().matchIndex).toBe(0)

    useViewer.getState().prevMatch()
    expect(useViewer.getState().matchIndex).toBe(1)
  })

  it('drops expanded paths saved in the old format', async () => {
    localStorage.setItem(
      'jsongaze',
      JSON.stringify({
        selected: 'imported',
        expandedByFile: { imported: { $: true, '$.flags': false } },
      }),
    )
    await useViewer.getState().importJsonFile(jsonFile('comments.json', comments))
    expect(useViewer.getState().expanded).toEqual({ '': true })
  })

  it('keeps matches-only when search is cleared', async () => {
    await useViewer.getState().importJsonFile(jsonFile('search.json', searchFile))
    useViewer.getState().setMatchesOnly(false)
    useViewer.getState().runSearch('apple', 'value', [])
    useViewer.getState().clearSearch()
    expect(useViewer.getState().matchesOnly).toBe(false)
    expect(useViewer.getState().matchList).toEqual([])
    expect(JSON.parse(localStorage.getItem('jsongaze') ?? '{}').matchesOnly).toBe(false)
  })
})
