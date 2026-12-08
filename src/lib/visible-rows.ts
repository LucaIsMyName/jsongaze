import { childAt, childCount, isBranch, isPathOpen, isUnder, objectKeys } from '@/lib/json-expansion'
import { childPath, pointerPrefixes, ROOT_PATH } from '@/lib/json-search'

export const FULL_RENDER_LIMIT = 200
export const FALLBACK_WINDOW = 40
export const OVERSCAN = 12
export const PREVIEW_CHAR_LIMIT = 2000

export type RowHeights = { leaf: number; branch: number }

export type ShownFilter = {
  matchPaths: Record<string, true>
  matchVisiblePaths: Record<string, true>
}

export type ChildLayout = {
  mode: 'all' | 'window'
  indexes: number[] | null
  count: number
  stride: number
  prefix: Float64Array | null
  total: number
}

export type RowWindow = {
  from: number
  to: number
  top: number
  bottom: number
}

type Branch = Record<string, unknown> | unknown[]

export function displayPreview(text: string): string {
  if (text.length <= PREVIEW_CHAR_LIMIT) return text
  return `${text.slice(0, PREVIEW_CHAR_LIMIT)}…`
}

export function shownWhenFiltering(
  path: string,
  matchPaths: Record<string, true>,
  matchVisiblePaths: Record<string, true>,
) {
  if (matchVisiblePaths[path]) return true
  for (const prefix of pointerPrefixes(path)) {
    if (prefix !== path && matchPaths[prefix]) return true
  }
  return false
}

export function buildChildLayout(
  value: Branch,
  path: string,
  expanded: Record<string, boolean>,
  openUnder: readonly string[],
  filter: ShownFilter | null,
  heights: RowHeights,
): ChildLayout {
  const indexes = filter ? shownIndexes(value, path, filter) : null
  const count = indexes ? indexes.length : childCount(value)
  if (count <= FULL_RENDER_LIMIT) {
    return { mode: 'all', indexes, count, stride: 0, prefix: null, total: 0 }
  }

  if (!hasOpenDescendant(path, expanded, openUnder)) {
    const kind = uniformKind(value, indexes)
    if (kind) {
      const stride = kind === 'branch' ? heights.branch : heights.leaf
      if (stride > 0) {
        return { mode: 'window', indexes, count, stride, prefix: null, total: count * stride }
      }
    }
  }

  const prefix = new Float64Array(count + 1)
  for (let shown = 0; shown < count; shown++) {
    const index = indexes ? indexes[shown] : shown
    const child = childAt(value, index)
    const nextPath = childPath(path, child.key)
    prefix[shown + 1] =
      prefix[shown] + subtreeHeight(child.value, nextPath, expanded, openUnder, filter, heights)
  }
  return { mode: 'window', indexes, count, stride: 0, prefix, total: prefix[count] ?? 0 }
}

export function rowWindow(
  layout: ChildLayout,
  viewTop: number,
  viewHeight: number,
  overscan: number,
): RowWindow {
  const { count, total, stride, prefix } = layout
  if (count === 0 || total <= 0) return { from: 0, to: 0, top: 0, bottom: 0 }

  const viewBottom = viewTop + viewHeight
  if (viewBottom <= 0) return { from: 0, to: 0, top: 0, bottom: total }
  if (viewTop >= total) return { from: count, to: count, top: total, bottom: 0 }

  if (stride > 0) {
    const over = overscan * stride
    const from = clamp(Math.floor((viewTop - over) / stride), 0, count)
    const to = clamp(Math.ceil((viewBottom + over) / stride), from, count)
    return { from, to, top: from * stride, bottom: (count - to) * stride }
  }

  if (!prefix) return { from: 0, to: Math.min(count, FALLBACK_WINDOW), top: 0, bottom: 0 }

  let from = firstRowEndingAfter(prefix, Math.max(0, viewTop))
  let to = firstRowStartingAtOrAfter(prefix, viewBottom)
  from = Math.max(0, from - overscan)
  to = Math.min(count, Math.max(from, to + overscan))
  return { from, to, top: prefix[from] ?? 0, bottom: total - (prefix[to] ?? total) }
}

export function scrollOffsetOfPath(
  document: unknown,
  path: string,
  expanded: Record<string, boolean>,
  openUnder: readonly string[],
  filter: ShownFilter | null,
  heights: RowHeights,
): number | null {
  if (path === ROOT_PATH) return 0
  const tokens = pointerTokens(path)
  let node: unknown = document
  let nodePath = ROOT_PATH
  let y = rowHeight(node, heights)

  for (let depth = 0; depth < tokens.length; depth++) {
    if (!isBranch(node)) return null
    const realIndex = findChildIndex(node, tokens[depth] ?? '')
    if (realIndex < 0) return null
    for (let index = 0; index < realIndex; index++) {
      const earlier = childAt(node, index)
      const earlierPath = childPath(nodePath, earlier.key)
      if (filter && !shownWhenFiltering(earlierPath, filter.matchPaths, filter.matchVisiblePaths)) {
        continue
      }
      y += subtreeHeight(earlier.value, earlierPath, expanded, openUnder, filter, heights)
    }
    const child = childAt(node, realIndex)
    const nextPath = childPath(nodePath, child.key)
    if (filter && !shownWhenFiltering(nextPath, filter.matchPaths, filter.matchVisiblePaths)) return null
    node = child.value
    nodePath = nextPath
    if (depth < tokens.length - 1) y += rowHeight(node, heights)
  }
  return y
}

function shownIndexes(value: Branch, path: string, filter: ShownFilter): number[] {
  const count = childCount(value)
  const indexes: number[] = []
  for (let index = 0; index < count; index++) {
    const child = childAt(value, index)
    const nextPath = childPath(path, child.key)
    if (shownWhenFiltering(nextPath, filter.matchPaths, filter.matchVisiblePaths)) indexes.push(index)
  }
  return indexes
}

function hasOpenDescendant(
  path: string,
  expanded: Record<string, boolean>,
  openUnder: readonly string[],
): boolean {
  for (const marker of openUnder) {
    if (marker === path || isUnder(path, marker) || isUnder(marker, path)) return true
  }
  const prefix = path === ROOT_PATH ? '/' : `${path}/`
  for (const key of Object.keys(expanded)) {
    if (expanded[key] && key.startsWith(prefix)) return true
  }
  return false
}

function uniformKind(value: Branch, indexes: number[] | null): 'leaf' | 'branch' | null {
  const count = indexes ? indexes.length : childCount(value)
  if (count === 0) return null
  let kind: 'leaf' | 'branch' | null = null
  for (let shown = 0; shown < count; shown++) {
    const index = indexes ? indexes[shown] : shown
    const next = isBranch(childValue(value, index)) ? 'branch' : 'leaf'
    if (kind === null) kind = next
    else if (kind !== next) return null
  }
  return kind
}

function childValue(value: Branch, index: number): unknown {
  return Array.isArray(value) ? value[index] : childAt(value, index).value
}

function subtreeHeight(
  value: unknown,
  path: string,
  expanded: Record<string, boolean>,
  openUnder: readonly string[],
  filter: ShownFilter | null,
  heights: RowHeights,
): number {
  const header = rowHeight(value, heights)
  if (!isBranch(value) || !isPathOpen(path, expanded, openUnder)) return header
  let total = header
  const count = childCount(value)
  for (let index = 0; index < count; index++) {
    const child = childAt(value, index)
    const nextPath = childPath(path, child.key)
    if (filter && !shownWhenFiltering(nextPath, filter.matchPaths, filter.matchVisiblePaths)) continue
    total += subtreeHeight(child.value, nextPath, expanded, openUnder, filter, heights)
  }
  return total
}

function rowHeight(value: unknown, heights: RowHeights): number {
  return isBranch(value) ? heights.branch : heights.leaf
}

function findChildIndex(value: Branch, token: string): number {
  if (Array.isArray(value)) {
    if (!/^\d+$/.test(token)) return -1
    const index = Number(token)
    if (index >= value.length) return -1
    return index
  }
  return childAtKeyIndex(value, token)
}

function childAtKeyIndex(value: Record<string, unknown>, token: string): number {
  return objectKeys(value).indexOf(token)
}

function pointerTokens(path: string): string[] {
  if (path === ROOT_PATH) return []
  return path.slice(1).split('/').map(decodePointerToken)
}

function decodePointerToken(token: string): string {
  return token.replaceAll('~1', '/').replaceAll('~0', '~')
}

function firstRowEndingAfter(prefix: Float64Array, y: number): number {
  const last = prefix.length - 2
  if (last < 0) return 0
  let lo = 0
  let hi = last
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if ((prefix[mid + 1] ?? 0) <= y) lo = mid + 1
    else hi = mid
  }
  return lo
}

function firstRowStartingAtOrAfter(prefix: Float64Array, y: number): number {
  let lo = 0
  let hi = prefix.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if ((prefix[mid] ?? 0) < y) lo = mid + 1
    else hi = mid
  }
  return lo
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
