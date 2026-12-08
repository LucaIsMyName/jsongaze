import { create } from 'zustand'
import {
  addOpenUnder,
  clearExpandedUnder,
  collectBranchPaths,
  EXPLICIT_BRANCH_LIMIT,
  isBranch,
  PERSIST_EXPANDED_LIMIT,
  removeOpenUnder,
} from '@/lib/json-expansion'
import { getImported, setImported } from '@/lib/imported-json-db'
import { parseJsonDocument } from '@/lib/parse-json'
import {
  ALL_JSON_SEARCH_TYPES,
  pointerPrefixes,
  ROOT_PATH,
  searchJson,
  type JsonSearchScope,
  type JsonSearchType,
} from '@/lib/json-search'

const storageKey = 'jsongaze'
const fileId = 'imported'

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error'
type ExpandedMap = Record<string, boolean>

type SavedSearchPrefs = {
  searchDraft: string
  searchScope: JsonSearchScope
  searchTypes: JsonSearchType[]
}

type SavedViewer = {
  selected: string | null
  expandedByFile: Record<string, ExpandedMap>
  openUnderByFile?: Record<string, string[]>
  searchDraft?: string
  searchScope?: JsonSearchScope
  searchTypes?: JsonSearchType[]
  syntaxHighlight?: boolean
  matchesOnly?: boolean
  theme?: 'light' | 'dark'
}

export type ImportedMeta = { displayName: string }

type ViewerState = {
  importedMeta: ImportedMeta | null
  filesReady: boolean
  selected: string | null
  document: unknown
  status: LoadStatus
  error: string | null
  expanded: ExpandedMap
  openUnder: string[]
  searchDraft: string
  searchQuery: string
  searchScope: JsonSearchScope
  searchTypes: JsonSearchType[]
  matchPaths: Record<string, true>
  matchKeyAtPath: Record<string, true>
  matchValueAtPath: Record<string, true>
  matchVisiblePaths: Record<string, true>
  matchList: string[]
  matchIndex: number
  matchFocus: number
  matchCount: number
  matchesOnly: boolean
  syntaxHighlight: boolean
  theme: 'light' | 'dark'
  loadFiles: () => Promise<void>
  importJsonFile: (file: File) => Promise<void>
  setOpen: (path: string, open: boolean) => void
  expandAll: () => void
  collapseAll: () => void
  expandSubtree: (path: string, value: unknown) => void
  collapseSubtree: (path: string, value: unknown) => void
  setSearchDraft: (draft: string) => void
  setSearchScope: (scope: JsonSearchScope) => void
  setSearchTypes: (types: JsonSearchType[]) => void
  clearSearchDraft: () => void
  clearSearchScope: () => void
  clearSearchTypes: () => void
  runSearch: (query: string, scope: JsonSearchScope, types: JsonSearchType[]) => void
  nextMatch: () => void
  prevMatch: () => void
  setMatchesOnly: (on: boolean) => void
  clearSearch: () => void
  setSyntaxHighlight: (on: boolean) => void
  setTheme: (theme: 'light' | 'dark') => void
}

const rootExpanded: ExpandedMap = { [ROOT_PATH]: true }

const emptyMatchState = {
  searchQuery: '',
  matchPaths: {} as Record<string, true>,
  matchKeyAtPath: {} as Record<string, true>,
  matchValueAtPath: {} as Record<string, true>,
  matchVisiblePaths: {} as Record<string, true>,
  matchList: [] as string[],
  matchIndex: -1,
  matchFocus: 0,
  matchCount: 0,
}

function defaultSearchPrefs(): SavedSearchPrefs {
  return {
    searchDraft: '',
    searchScope: 'both',
    searchTypes: [],
  }
}

function parseSearchScope(value: unknown): JsonSearchScope {
  if (value === 'key' || value === 'value' || value === 'both') return value
  return 'both'
}

function parseSearchTypes(value: unknown): JsonSearchType[] {
  if (!Array.isArray(value)) return []
  const allowed = new Set(ALL_JSON_SEARCH_TYPES)
  return value.filter((t): t is JsonSearchType => typeof t === 'string' && allowed.has(t as JsonSearchType))
}

function searchPrefsFromSaved(saved: SavedViewer): SavedSearchPrefs {
  return {
    searchDraft: typeof saved.searchDraft === 'string' ? saved.searchDraft : '',
    searchScope: parseSearchScope(saved.searchScope),
    searchTypes:
      saved.searchTypes === undefined ? [] : parseSearchTypes(saved.searchTypes),
  }
}

function openUnderByFileFrom(value: unknown): Record<string, string[]> {
  if (!value || typeof value !== 'object') return {}
  const next: Record<string, string[]> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (!Array.isArray(entry)) continue
    next[key] = entry.filter((path): path is string => typeof path === 'string')
  }
  return next
}

function readSaved(): SavedViewer {
  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return { selected: null, expandedByFile: {} }
    const parsed = JSON.parse(raw) as Partial<SavedViewer>
    return {
      selected: typeof parsed.selected === 'string' ? parsed.selected : null,
      expandedByFile:
        parsed.expandedByFile && typeof parsed.expandedByFile === 'object'
          ? parsed.expandedByFile
          : {},
      openUnderByFile: openUnderByFileFrom(parsed.openUnderByFile),
      searchDraft: typeof parsed.searchDraft === 'string' ? parsed.searchDraft : undefined,
      searchScope: parsed.searchScope,
      searchTypes: parsed.searchTypes,
      syntaxHighlight: typeof parsed.syntaxHighlight === 'boolean' ? parsed.syntaxHighlight : undefined,
      matchesOnly: typeof parsed.matchesOnly === 'boolean' ? parsed.matchesOnly : undefined,
      theme: parsed.theme === 'dark' || parsed.theme === 'light' ? parsed.theme : undefined,
    }
  } catch {
    return { selected: null, expandedByFile: {} }
  }
}

function writeSaved(next: SavedViewer) {
  localStorage.setItem(storageKey, JSON.stringify(next))
}

function savedTheme(): 'light' | 'dark' {
  return readSaved().theme === 'dark' ? 'dark' : 'light'
}

function applyTheme(theme: 'light' | 'dark') {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

applyTheme(savedTheme())

function persistSearchPrefs(prefs: SavedSearchPrefs) {
  const saved = readSaved()
  writeSaved({
    ...saved,
    searchDraft: prefs.searchDraft,
    searchScope: prefs.searchScope,
    searchTypes: prefs.searchTypes,
  })
}

function currentSearchPrefs(get: () => ViewerState): SavedSearchPrefs {
  const { searchDraft, searchScope, searchTypes } = get()
  return { searchDraft, searchScope, searchTypes: [...searchTypes] }
}

function rerunSearchIfReady(get: () => ViewerState) {
  const { searchDraft, searchScope, searchTypes, status, document } = get()
  if (status !== 'ready' || document == null) return
  const trimmed = searchDraft.trim()
  if (!trimmed) return
  get().runSearch(trimmed, searchScope, searchTypes)
}

function expandedFor(fileId: string) {
  const saved = readSaved().expandedByFile[fileId]
  if (!saved || '$' in saved) return { ...rootExpanded }
  return saved
}

function openUnderFor(fileId: string) {
  return readSaved().openUnderByFile?.[fileId] ?? []
}

function savedMatchesOnly() {
  const saved = readSaved().matchesOnly
  return saved === undefined ? true : saved
}

function revealMatch(
  set: (partial: Partial<ViewerState>) => void,
  get: () => ViewerState,
  index: number,
) {
  const { matchList, matchFocus } = get()
  const path = matchList[index]
  if (path === undefined) return
  const expanded = { ...get().expanded }
  for (const prefix of pointerPrefixes(path)) expanded[prefix] = true
  set({ matchIndex: index, matchFocus: matchFocus + 1, expanded })
  persistExpanded(get)
}

function persistExpanded(get: () => ViewerState) {
  const selected = get().selected
  if (!selected) return
  const saved = readSaved()
  const expanded = get().expanded
  const storedExpanded =
    Object.keys(expanded).length > PERSIST_EXPANDED_LIMIT ? { ...rootExpanded } : expanded
  writeSaved({
    ...saved,
    selected,
    expandedByFile: { ...saved.expandedByFile, [selected]: storedExpanded },
    openUnderByFile: { ...saved.openUnderByFile, [selected]: get().openUnder },
  })
}

const bootPrefs = searchPrefsFromSaved(readSaved())
let importSerial = 0

function openImported(
  set: (partial: Partial<ViewerState>) => void,
  get: () => ViewerState,
  entry: { displayName: string; document: unknown },
) {
  const saved = readSaved()
  writeSaved({ ...saved, selected: fileId })
  set({
    importedMeta: { displayName: entry.displayName },
    selected: fileId,
    document: entry.document,
    status: 'ready',
    error: null,
    expanded: expandedFor(fileId),
    openUnder: openUnderFor(fileId),
    ...emptyMatchState,
  })
  rerunSearchIfReady(get)
}

export const useViewer = create<ViewerState>((set, get) => ({
  importedMeta: null,
  filesReady: false,
  selected: null,
  document: null,
  status: 'idle',
  error: null,
  expanded: { ...rootExpanded },
  openUnder: [],
  searchDraft: bootPrefs.searchDraft,
  searchScope: bootPrefs.searchScope,
  searchTypes: bootPrefs.searchTypes,
  matchesOnly: savedMatchesOnly(),
  syntaxHighlight: readSaved().syntaxHighlight !== false,
  theme: savedTheme(),
  ...emptyMatchState,
  loadFiles: async () => {
    try {
      const entry = await getImported()
      if (!entry) {
        const saved = readSaved()
        if (saved.selected) writeSaved({ ...saved, selected: null })
        set({
          importedMeta: null,
          filesReady: true,
          selected: null,
          document: null,
          status: 'idle',
          error: null,
          expanded: { ...rootExpanded },
          openUnder: [],
        })
        return
      }
      openImported(set, get, entry)
      set({ filesReady: true })
    } catch {
      set({
        importedMeta: null,
        filesReady: true,
        selected: null,
        document: null,
        status: 'error',
        error: 'Could not load the saved file.',
      })
    }
  },
  importJsonFile: async (file) => {
    const previous = { document: get().document, status: get().status, selected: get().selected }
    const generation = ++importSerial
    set({ status: 'loading', error: null })

    let document: unknown
    try {
      const text = await file.text()
      document = parseJsonDocument(text)
    } catch {
      if (generation !== importSerial) return
      set({
        error: 'Invalid JSON file.',
        status: previous.status,
        document: previous.document,
        selected: previous.selected,
      })
      return
    }

    if (generation !== importSerial) return
    openImported(set, get, { displayName: file.name, document })
    await new Promise((resolve) => {
      setTimeout(resolve, 0)
    })
    if (generation !== importSerial) return

    try {
      await setImported({
        displayName: file.name,
        document,
        updatedAt: Date.now(),
      })
    } catch {
      if (generation !== importSerial) return
      set({ error: 'File too large to store in the browser.' })
      return
    }

    if (generation !== importSerial && get().status === 'ready') {
      const current = get()
      try {
        await setImported({
          displayName: current.importedMeta?.displayName ?? file.name,
          document: current.document,
          updatedAt: Date.now(),
        })
      } catch {
        // The newer import reports its own storage failure.
      }
    }
  },
  setOpen: (path, open) => {
    const expanded = { ...get().expanded, [path]: open }
    set({ expanded })
    persistExpanded(get)
  },
  expandAll: () => {
    const { document, status } = get()
    if (status !== 'ready' || document == null) return
    const branches = collectBranchPaths(document, ROOT_PATH, EXPLICIT_BRANCH_LIMIT)
    if (!branches) {
      set({ expanded: { [ROOT_PATH]: true }, openUnder: [ROOT_PATH] })
      persistExpanded(get)
      return
    }
    const expanded = Object.fromEntries(branches.map((path) => [path, true]))
    set({ expanded, openUnder: [] })
    persistExpanded(get)
  },
  collapseAll: () => {
    const { document, status } = get()
    if (status !== 'ready' || document == null) return
    const branches = collectBranchPaths(document, ROOT_PATH, EXPLICIT_BRANCH_LIMIT)
    if (!branches) {
      set({ expanded: { [ROOT_PATH]: true }, openUnder: [] })
      persistExpanded(get)
      return
    }
    const expanded = Object.fromEntries(branches.map((path) => [path, path === ROOT_PATH]))
    set({ expanded, openUnder: [] })
    persistExpanded(get)
  },
  expandSubtree: (path, value) => {
    if (!isBranch(value)) return
    const branches = collectBranchPaths(value, path, EXPLICIT_BRANCH_LIMIT)
    if (!branches) {
      const expanded = clearExpandedUnder(get().expanded, path)
      for (const prefix of pointerPrefixes(path)) expanded[prefix] = true
      set({ expanded, openUnder: addOpenUnder(get().openUnder, path) })
      persistExpanded(get)
      return
    }
    const targets = new Set([...pointerPrefixes(path), ...branches])
    const expanded = { ...get().expanded }
    for (const key of targets) expanded[key] = true
    set({ expanded })
    persistExpanded(get)
  },
  collapseSubtree: (path, value) => {
    if (!isBranch(value)) return
    const branches = collectBranchPaths(value, path, EXPLICIT_BRANCH_LIMIT)
    const openUnder = removeOpenUnder(get().openUnder, path)
    if (!branches) {
      const expanded = clearExpandedUnder(get().expanded, path)
      expanded[path] = false
      set({ expanded, openUnder })
      persistExpanded(get)
      return
    }
    const expanded = { ...get().expanded }
    for (const key of branches) expanded[key] = false
    set({ expanded, openUnder })
    persistExpanded(get)
  },
  setSearchDraft: (draft) => {
    set({ searchDraft: draft })
    persistSearchPrefs({ ...currentSearchPrefs(get), searchDraft: draft })
  },
  setSearchScope: (scope) => {
    set({ searchScope: scope })
    persistSearchPrefs({ ...currentSearchPrefs(get), searchScope: scope })
  },
  setSearchTypes: (types) => {
    set({ searchTypes: types })
    persistSearchPrefs({ ...currentSearchPrefs(get), searchTypes: types })
  },
  clearSearchDraft: () => {
    set({ searchDraft: '', ...emptyMatchState })
    persistSearchPrefs({ ...currentSearchPrefs(get), searchDraft: '' })
  },
  clearSearchScope: () => {
    const scope: JsonSearchScope = 'both'
    set({ searchScope: scope })
    persistSearchPrefs({ ...currentSearchPrefs(get), searchScope: scope })
    rerunSearchIfReady(get)
  },
  clearSearchTypes: () => {
    set({ searchTypes: [] })
    persistSearchPrefs({ ...currentSearchPrefs(get), searchTypes: [] })
    rerunSearchIfReady(get)
  },
  runSearch: (query, scope, types) => {
    const { document, status } = get()
    const trimmed = query.trim()
    if (!trimmed) {
      get().clearSearch()
      return
    }
    if (status !== 'ready' || document == null) return

    const result = searchJson(document, trimmed, scope, types)
    const expanded = { ...get().expanded }
    for (const path of result.pathsToOpen) expanded[path] = true

    const resolvedTypes = types.length === 0 ? [...ALL_JSON_SEARCH_TYPES] : [...types]
    const matchList = Object.keys(result.matchPaths)

    set({
      searchDraft: trimmed,
      searchQuery: trimmed,
      searchScope: scope,
      searchTypes: resolvedTypes,
      matchPaths: result.matchPaths,
      matchKeyAtPath: result.matchKeyAtPath,
      matchValueAtPath: result.matchValueAtPath,
      matchVisiblePaths: Object.fromEntries(result.pathsToOpen.map((path) => [path, true as const])),
      matchList,
      matchIndex: matchList.length > 0 ? 0 : -1,
      matchFocus: get().matchFocus + 1,
      matchCount: result.matchCount,
      expanded,
    })
    persistSearchPrefs({
      searchDraft: trimmed,
      searchScope: scope,
      searchTypes: types.length === 0 ? [] : [...types],
    })
    persistExpanded(get)
  },
  nextMatch: () => {
    const { matchList, matchIndex } = get()
    if (matchList.length === 0) return
    const next = matchIndex < 0 ? 0 : (matchIndex + 1) % matchList.length
    revealMatch(set, get, next)
  },
  prevMatch: () => {
    const { matchList, matchIndex } = get()
    if (matchList.length === 0) return
    const prev = matchIndex <= 0 ? matchList.length - 1 : matchIndex - 1
    revealMatch(set, get, prev)
  },
  setMatchesOnly: (on) => {
    const saved = readSaved()
    writeSaved({ ...saved, matchesOnly: on })
    set({ matchesOnly: on })
  },
  clearSearch: () => {
    const prefs = defaultSearchPrefs()
    set({ ...prefs, ...emptyMatchState })
    persistSearchPrefs(prefs)
  },
  setSyntaxHighlight: (on) => {
    const saved = readSaved()
    writeSaved({ ...saved, syntaxHighlight: on })
    set({ syntaxHighlight: on })
  },
  setTheme: (theme) => {
    const saved = readSaved()
    writeSaved({ ...saved, theme })
    applyTheme(theme)
    set({ theme })
  },
}))