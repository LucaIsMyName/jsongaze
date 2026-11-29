export type JsonSearchType = 'string' | 'number' | 'boolean' | 'null' | 'array' | 'object'
export type JsonSearchScope = 'key' | 'value' | 'both'

export const ALL_JSON_SEARCH_TYPES: JsonSearchType[] = [
  'string',
  'number',
  'boolean',
  'null',
  'array',
  'object',
]

export type JsonSearchResult = {
  matchPaths: Record<string, true>
  matchKeyAtPath: Record<string, true>
  matchValueAtPath: Record<string, true>
  matchCount: number
  pathsToOpen: string[]
}

function isBranch(value: unknown): value is Record<string, unknown> | unknown[] {
  return typeof value === 'object' && value !== null
}

export function valueType(value: unknown): JsonSearchType {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  if (typeof value === 'object') return 'object'
  if (typeof value === 'boolean') return 'boolean'
  if (typeof value === 'number') return 'number'
  if (typeof value === 'string') return 'string'
  return 'string'
}

export function previewValue(value: unknown): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) return `${value.length} ${value.length === 1 ? 'item' : 'items'}`
  if (typeof value === 'object') {
    const count = Object.keys(value).length
    return `${count} ${count === 1 ? 'key' : 'keys'}`
  }
  if (typeof value === 'string') return JSON.stringify(value)
  return String(value)
}

function matchesQuery(text: string, query: string): boolean {
  return text.toLowerCase().includes(query.toLowerCase())
}

function typesAllow(types: JsonSearchType[], value: unknown): boolean {
  const allowed = types.length === 0 ? ALL_JSON_SEARCH_TYPES : types
  return allowed.includes(valueType(value))
}

export const ROOT_PATH = ''

/** RFC 6901: escape `~` first, then `/`. */
export function encodePointerToken(token: string): string {
  return token.replaceAll('~', '~0').replaceAll('/', '~1')
}

export function childPath(parent: string, token: string): string {
  return `${parent}/${encodePointerToken(token)}`
}

export function pointerPrefixes(path: string): string[] {
  if (path === ROOT_PATH) return [ROOT_PATH]
  const prefixes = [ROOT_PATH]
  for (let index = 1; index < path.length; index++) {
    if (path[index] === '/') prefixes.push(path.slice(0, index))
  }
  prefixes.push(path)
  return prefixes
}

export function searchJson(
  document: unknown,
  query: string,
  scope: JsonSearchScope,
  types: JsonSearchType[],
): JsonSearchResult {
  const trimmed = query.trim()
  if (!trimmed) {
    return {
      matchPaths: {},
      matchKeyAtPath: {},
      matchValueAtPath: {},
      matchCount: 0,
      pathsToOpen: [],
    }
  }

  const matchPaths: Record<string, true> = {}
  const matchKeyAtPath: Record<string, true> = {}
  const matchValueAtPath: Record<string, true> = {}
  const openSet = new Set<string>()

  function recordMatch(path: string, keyHit: boolean, valueHit: boolean) {
    if (!keyHit && !valueHit) return
    matchPaths[path] = true
    if (keyHit) matchKeyAtPath[path] = true
    if (valueHit) matchValueAtPath[path] = true
    for (const prefix of pointerPrefixes(path)) openSet.add(prefix)
  }

  function walk(value: unknown, path: string, keyName: string | null) {
    let keyHit = false
    let valueHit = false

    if (scope === 'key' || scope === 'both') {
      if (keyName !== null && matchesQuery(keyName, trimmed)) keyHit = true
    }

    if (scope === 'value' || scope === 'both') {
      if (isBranch(value)) {
        const summary = previewValue(value)
        if (matchesQuery(summary, trimmed) && typesAllow(types, value)) valueHit = true
      } else if (typesAllow(types, value) && matchesQuery(previewValue(value), trimmed)) {
        valueHit = true
      }
    }

    recordMatch(path, keyHit, valueHit)

    if (!isBranch(value)) return

    if (Array.isArray(value)) {
      for (let index = 0; index < value.length; index++) {
        walk(value[index], childPath(path, String(index)), String(index))
      }
      return
    }

    for (const key of Object.keys(value)) {
      walk(value[key], childPath(path, key), key)
    }
  }

  walk(document, ROOT_PATH, null)

  return {
    matchPaths,
    matchKeyAtPath,
    matchValueAtPath,
    matchCount: Object.keys(matchPaths).length,
    pathsToOpen: [...openSet],
  }
}