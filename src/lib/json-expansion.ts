import { childPath, ROOT_PATH } from '@/lib/json-search'

/** Branch counts at or below this stay as an explicit expanded map. */
export const EXPLICIT_BRANCH_LIMIT = 400

/** Expanded maps larger than this are not written to localStorage. */
export const PERSIST_EXPANDED_LIMIT = 500

const keyCache = new WeakMap<object, string[]>()

export function isBranch(value: unknown): value is Record<string, unknown> | unknown[] {
  return typeof value === 'object' && value !== null
}

export function objectKeys(value: object): string[] {
  const cached = keyCache.get(value)
  if (cached) return cached
  const keys = Object.keys(value)
  keyCache.set(value, keys)
  return keys
}

export function childCount(value: Record<string, unknown> | unknown[]): number {
  return Array.isArray(value) ? value.length : objectKeys(value).length
}

export function childAt(
  value: Record<string, unknown> | unknown[],
  index: number,
): { key: string; value: unknown } {
  if (Array.isArray(value)) return { key: String(index), value: value[index] }
  const key = objectKeys(value)[index]
  return { key, value: value[key] }
}

export function parentPath(path: string): string | null {
  if (path === ROOT_PATH) return null
  const slash = path.lastIndexOf('/')
  if (slash <= 0) return ROOT_PATH
  return path.slice(0, slash)
}

/** True when `path` is strictly inside `parent`. */
export function isUnder(parent: string, path: string): boolean {
  if (parent === path) return false
  if (parent === ROOT_PATH) return path.startsWith('/')
  return path.startsWith(`${parent}/`)
}

export function isPathOpen(
  path: string,
  expanded: Record<string, boolean>,
  openUnder: readonly string[],
): boolean {
  if (Object.prototype.hasOwnProperty.call(expanded, path)) return expanded[path]
  if (openUnder.includes(path)) return true

  let ancestor = parentPath(path)
  while (ancestor !== null) {
    if (Object.prototype.hasOwnProperty.call(expanded, ancestor) && expanded[ancestor] === false) {
      return false
    }
    if (openUnder.includes(ancestor)) return true
    ancestor = parentPath(ancestor)
  }
  return path === ROOT_PATH
}

/** Every branch path, or null when the tree is wider than `limit`. */
export function collectBranchPaths(
  value: unknown,
  path = ROOT_PATH,
  limit = Number.POSITIVE_INFINITY,
): string[] | null {
  const paths: string[] = []
  return walkBranches(value, path, paths, limit) ? paths : null
}

function walkBranches(value: unknown, path: string, paths: string[], limit: number): boolean {
  if (!isBranch(value)) return true
  if (paths.length >= limit) return false
  paths.push(path)
  if (Array.isArray(value)) {
    for (let index = 0; index < value.length; index++) {
      if (!walkBranches(value[index], childPath(path, String(index)), paths, limit)) return false
    }
    return true
  }
  for (const key of objectKeys(value)) {
    if (!walkBranches(value[key], childPath(path, key), paths, limit)) return false
  }
  return true
}

export function addOpenUnder(openUnder: readonly string[], path: string): string[] {
  const covered = openUnder.some((marker) => marker === path || isUnder(marker, path))
  const kept = openUnder.filter((marker) => marker === path || !isUnder(path, marker))
  if (covered) return kept
  return [...kept, path]
}

export function removeOpenUnder(openUnder: readonly string[], path: string): string[] {
  return openUnder.filter((marker) => marker !== path && !isUnder(path, marker))
}

export function clearExpandedUnder(
  expanded: Record<string, boolean>,
  path: string,
): Record<string, boolean> {
  const prefix = path === ROOT_PATH ? '/' : `${path}/`
  const next: Record<string, boolean> = {}
  for (const key of Object.keys(expanded)) {
    if (key.startsWith(prefix)) continue
    next[key] = expanded[key]
  }
  return next
}
