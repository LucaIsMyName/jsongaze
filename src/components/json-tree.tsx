import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
  type UIEvent,
} from 'react'
import {
  BinaryIcon,
  BracesIcon,
  BracketsIcon,
  CheckIcon,
  ChevronRightIcon,
  CircleSlashIcon,
  CopyIcon,
  HashIcon,
  QuoteIcon,
  ToggleLeftIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@/components/ui/context-menu'
import { HighlightedText } from '@/components/highlighted-text'
import { cn } from 'cn'
import { childAt, isBranch, isPathOpen } from '@/lib/json-expansion'
import { childPath, previewValue, ROOT_PATH } from '@/lib/json-search'
import {
  buildChildLayout,
  displayPreview,
  FALLBACK_WINDOW,
  OVERSCAN,
  rowWindow,
  scrollOffsetOfPath,
  type ChildLayout,
  type RowHeights,
  type ShownFilter,
} from '@/lib/visible-rows'
import { useViewer } from '@/store'

const MAX_STICKY_DEPTH = 8
const DEFAULT_ROW_HEIGHTS: RowHeights = { leaf: 24, branch: 29 }

type JsonNodeProps = {
  name: string | null
  value: unknown
  path: string
  depth?: number
}

type BranchValue = Record<string, unknown> | unknown[]

type JsonScrollSnapshot = {
  scrollTop: number
  clientHeight: number
  element: HTMLDivElement | null
}

const JsonScrollContext = createContext<JsonScrollSnapshot>({
  scrollTop: 0,
  clientHeight: 0,
  element: null,
})

const RowHeightContext = createContext<{
  heights: RowHeights
  known: { leaf: boolean; branch: boolean }
  setKind: (kind: keyof RowHeights, height: number) => void
} | null>(null)

export function JsonScrollProvider({
  scrollRef,
  children,
}: {
  scrollRef: RefObject<HTMLDivElement | null>
  children: ReactNode
}) {
  const [snapshot, setSnapshot] = useState<JsonScrollSnapshot>({
    scrollTop: 0,
    clientHeight: 0,
    element: null,
  })

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    let frame = 0
    const publish = () => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const scrollTop = el.scrollTop
        const clientHeight = el.clientHeight
        setSnapshot((current) => {
          if (
            current.element === el &&
            current.scrollTop === scrollTop &&
            current.clientHeight === clientHeight
          ) {
            return current
          }
          return { scrollTop, clientHeight, element: el }
        })
      })
    }
    publish()
    el.addEventListener('scroll', publish, { passive: true })
    const observer = new ResizeObserver(publish)
    observer.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      el.removeEventListener('scroll', publish)
      observer.disconnect()
    }
  }, [scrollRef])

  return <JsonScrollContext.Provider value={snapshot}>{children}</JsonScrollContext.Provider>
}

function RowHeightProvider({ children }: { children: ReactNode }) {
  const [heights, setHeights] = useState(DEFAULT_ROW_HEIGHTS)
  const known = useRef({ leaf: false, branch: false })
  const setKind = useCallback((kind: keyof RowHeights, height: number) => {
    if (known.current[kind]) return
    known.current[kind] = true
    setHeights((current) => (current[kind] === height ? current : { ...current, [kind]: height }))
  }, [])
  const value = useMemo(
    () => ({ heights, known: known.current, setKind }),
    [heights, setKind],
  )
  return <RowHeightContext.Provider value={value}>{children}</RowHeightContext.Provider>
}

function useRowHeights() {
  return useContext(RowHeightContext)?.heights ?? DEFAULT_ROW_HEIGHTS
}

export function JsonDocumentView({
  scrollRef,
  documentValue,
}: {
  scrollRef: RefObject<HTMLDivElement | null>
  documentValue: unknown
}) {
  return (
    <JsonScrollProvider scrollRef={scrollRef}>
      <RowHeightProvider>
        <MatchScroller documentValue={documentValue}>
          <JsonNode name={null} value={documentValue} path={ROOT_PATH} depth={0} />
        </MatchScroller>
      </RowHeightProvider>
    </JsonScrollProvider>
  )
}

function typeLabel(value: unknown) {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  return typeof value
}

function typeColorClass(value: unknown) {
  if (value === null) return 'text-json-null'
  if (Array.isArray(value)) return 'text-json-array'
  if (typeof value === 'object') return 'text-json-object'
  if (typeof value === 'string') return 'text-json-string'
  if (typeof value === 'number') return 'text-json-number'
  if (typeof value === 'boolean') return 'text-json-boolean'
  return 'text-foreground'
}

function JsonTypeIcon({ value }: { value: unknown }) {
  const label = typeLabel(value)
  const className = 'size-3.5 shrink-0 text-muted-foreground'
  const icon =
    value === null ? (
      <CircleSlashIcon className={className} aria-hidden />
    ) : Array.isArray(value) ? (
      <BracketsIcon className={className} aria-hidden />
    ) : typeof value === 'object' ? (
      <BracesIcon className={className} aria-hidden />
    ) : typeof value === 'string' ? (
      <QuoteIcon className={className} aria-hidden />
    ) : typeof value === 'number' ? (
      <HashIcon className={className} aria-hidden />
    ) : typeof value === 'boolean' ? (
      <ToggleLeftIcon className={className} aria-hidden />
    ) : (
      <BinaryIcon className={className} aria-hidden />
    )

  return (
    <span className="inline-flex shrink-0 items-center" title={label} aria-label={label}>
      {icon}
    </span>
  )
}

function stickyCluster(isMatch: boolean) {
  return cn(
    'sticky left-0 z-10 flex shrink-0 items-center bg-background',
    isMatch && 'bg-bacground',
  )
}

function stickyFade(isMatch: boolean) {
  return cn(
    'pointer-events-none absolute inset-y-0 right-0 w-6 translate-x-full bg-linear-to-r to-transparent',
    isMatch ? 'from-muted' : 'from-background',
  )
}

function jsonCopyText(value: unknown) {
  return isBranch(value) ? JSON.stringify(value, null, 2) : JSON.stringify(value)
}

function CopyJsonButton({ value }: { value: unknown }) {
  const [copied, setCopied] = useState(false)
  const resetTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (resetTimer.current !== null) clearTimeout(resetTimer.current)
    }
  }, [])

  const onClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const text = jsonCopyText(value)
    if (text === undefined) return
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      if (resetTimer.current !== null) clearTimeout(resetTimer.current)
      resetTimer.current = setTimeout(() => setCopied(false), 1500)
    }, () => {})
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      aria-label="Copy JSON"
      className="shrink-0 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
      onClick={onClick}
    >
      {copied ? <CheckIcon aria-hidden /> : <CopyIcon aria-hidden />}
    </Button>
  )
}

function useMatchRow(path: string) {
  const active = useViewer((state) => state.matchList[state.matchIndex] === path)
  const focus = useViewer((state) => (state.matchList[state.matchIndex] === path ? state.matchFocus : 0))
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (focus === 0) return
    ref.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [focus])
  return { active, ref }
}

function BranchContextMenu({
  path,
  value,
  children,
}: {
  path: string
  value: Record<string, unknown> | unknown[]
  children: ReactNode
}) {
  const expandSubtree = useViewer((state) => state.expandSubtree)
  const collapseSubtree = useViewer((state) => state.collapseSubtree)

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onSelect={() => expandSubtree(path, value)}>Expand subtree</ContextMenuItem>
        <ContextMenuItem onSelect={() => collapseSubtree(path, value)}>Collapse subtree</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}

function useMeasuredRow(ref: RefObject<HTMLDivElement | null>, kind: keyof RowHeights) {
  const heights = useContext(RowHeightContext)
  useLayoutEffect(() => {
    if (!heights || heights.known[kind]) return
    const measured = ref.current?.offsetHeight ?? 0
    if (measured > 0) heights.setKind(kind, measured)
  })
}

function MatchScroller({
  documentValue,
  children,
}: {
  documentValue: unknown
  children: ReactNode
}) {
  const treeRef = useRef<HTMLDivElement>(null)
  const matchFocus = useViewer((state) => state.matchFocus)
  const matchIndex = useViewer((state) => state.matchIndex)
  const matchList = useViewer((state) => state.matchList)
  const expanded = useViewer((state) => state.expanded)
  const openUnder = useViewer((state) => state.openUnder)
  const matchesOnly = useViewer((state) => state.matchesOnly)
  const searchQuery = useViewer((state) => state.searchQuery)
  const matchPaths = useViewer((state) => state.matchPaths)
  const matchVisiblePaths = useViewer((state) => state.matchVisiblePaths)
  const scroll = useContext(JsonScrollContext)
  const heights = useRowHeights()

  useEffect(() => {
    scroll.element?.scrollTo({ top: 0 })
  }, [documentValue, scroll.element])

  useEffect(() => {
    if (matchFocus === 0) return
    const path = matchList[matchIndex]
    const scrollEl = scroll.element
    const treeEl = treeRef.current
    if (path === undefined || !scrollEl || !treeEl) return
    const escaped = typeof CSS !== 'undefined' && typeof CSS.escape === 'function' ? CSS.escape(path) : path
    if (treeEl.querySelector(`[data-json-path="${escaped}"]`)) return
    const filter: ShownFilter | null =
      matchesOnly && searchQuery ? { matchPaths, matchVisiblePaths } : null
    const offset = scrollOffsetOfPath(documentValue, path, expanded, openUnder, filter, heights)
    if (offset == null) return
    const treeTop =
      treeEl.getBoundingClientRect().top - scrollEl.getBoundingClientRect().top + scrollEl.scrollTop
    const target = treeTop + offset
    const top = scrollEl.scrollTop
    const bottom = top + scrollEl.clientHeight
    if (target >= top && target < bottom) return
    scrollEl.scrollTop = Math.max(0, target - scrollEl.clientHeight / 3)
  }, [
    matchFocus,
    matchIndex,
    matchList,
    documentValue,
    expanded,
    openUnder,
    matchesOnly,
    searchQuery,
    matchPaths,
    matchVisiblePaths,
    scroll.element,
    heights,
  ])

  return <div ref={treeRef}>{children}</div>
}

function childNodes(
  value: BranchValue,
  path: string,
  depth: number,
  layout: ChildLayout,
  from: number,
  to: number,
) {
  const nodes: ReactNode[] = []
  for (let shown = from; shown < to; shown++) {
    const index = layout.indexes ? layout.indexes[shown] : shown
    if (index === undefined) continue
    const child = childAt(value, index)
    const nextPath = childPath(path, child.key)
    nodes.push(
      <JsonNode key={nextPath} name={child.key} value={child.value} path={nextPath} depth={depth + 1} />,
    )
  }
  return nodes
}

function AllChildren({
  path,
  value,
  depth,
  layout,
}: {
  path: string
  value: BranchValue
  depth: number
  layout: ChildLayout
}) {
  return (
    <div className="ml-2 border-l border-border pl-2">
      {childNodes(value, path, depth, layout, 0, layout.count)}
    </div>
  )
}

function fallbackWindow(layout: ChildLayout): { from: number; to: number; top: number; bottom: number } {
  const to = Math.min(layout.count, FALLBACK_WINDOW)
  if (layout.stride > 0) {
    return { from: 0, to, top: 0, bottom: (layout.count - to) * layout.stride }
  }
  const covered = layout.prefix?.[to] ?? 0
  return { from: 0, to, top: 0, bottom: Math.max(0, layout.total - covered) }
}

function WindowedChildren({
  path,
  value,
  depth,
  layout,
}: {
  path: string
  value: BranchValue
  depth: number
  layout: ChildLayout
}) {
  const scroll = useContext(JsonScrollContext)
  const containerRef = useRef<HTMLDivElement>(null)
  const [contentTop, setContentTop] = useState(0)

  useLayoutEffect(() => {
    const el = containerRef.current
    const scrollEl = scroll.element
    if (!el || !scrollEl) return
    const top = el.getBoundingClientRect().top - scrollEl.getBoundingClientRect().top + scrollEl.scrollTop
    setContentTop((current) => (Math.abs(current - top) < 0.5 ? current : top))
  }, [scroll.element, scroll.scrollTop, scroll.clientHeight, layout.total])

  const range =
    !scroll.element || scroll.clientHeight <= 0
      ? fallbackWindow(layout)
      : rowWindow(layout, scroll.scrollTop - contentTop, scroll.clientHeight, OVERSCAN)

  return (
    <div ref={containerRef} className="ml-2 border-l border-border pl-2" style={{ overflowAnchor: 'none' }}>
      {range.top > 0 ? <div style={{ height: range.top }} /> : null}
      {childNodes(value, path, depth, layout, range.from, range.to)}
      {range.bottom > 0 ? <div style={{ height: range.bottom }} /> : null}
    </div>
  )
}

function JsonChildren({ path, value, depth }: { path: string; value: BranchValue; depth: number }) {
  const expanded = useViewer((state) => state.expanded)
  const openUnder = useViewer((state) => state.openUnder)
  const matchesOnly = useViewer((state) => state.matchesOnly)
  const searchQuery = useViewer((state) => state.searchQuery)
  const matchPaths = useViewer((state) => state.matchPaths)
  const matchVisiblePaths = useViewer((state) => state.matchVisiblePaths)
  const heights = useRowHeights()
  const filter = useMemo<ShownFilter | null>(() => {
    if (!matchesOnly || !searchQuery) return null
    return { matchPaths, matchVisiblePaths }
  }, [matchesOnly, searchQuery, matchPaths, matchVisiblePaths])
  const layout = useMemo(
    () => buildChildLayout(value, path, expanded, openUnder, filter, heights),
    [value, path, expanded, openUnder, filter, heights],
  )

  if (layout.mode === 'all') {
    return <AllChildren path={path} value={value} depth={depth} layout={layout} />
  }
  return <WindowedChildren path={path} value={value} depth={depth} layout={layout} />
}

export function JsonNode({ name, value, path, depth = 0 }: JsonNodeProps) {
  const open = useViewer((state) => isPathOpen(path, state.expanded, state.openUnder))
  const setOpen = useViewer((state) => state.setOpen)
  const searchQuery = useViewer((state) => state.searchQuery)
  const matchPaths = useViewer((state) => state.matchPaths)
  const matchKeyAtPath = useViewer((state) => state.matchKeyAtPath)
  const matchValueAtPath = useViewer((state) => state.matchValueAtPath)
  const { active, ref } = useMatchRow(path)
  const syntaxHighlight = useViewer((state) => state.syntaxHighlight)
  const typeColor = syntaxHighlight ? typeColorClass(value) : null
  const stickyDepth = Math.min(depth, MAX_STICKY_DEPTH)
  const isMatch = Boolean(matchPaths[path])
  const preview = displayPreview(previewValue(value))
  useMeasuredRow(ref, isBranch(value) ? 'branch' : 'leaf')
  const [scrolled, setScrolled] = useState(false)
  const onRowScroll = (event: UIEvent<HTMLElement>) => {
    const next = event.currentTarget.scrollLeft > 0
    setScrolled((current) => (current === next ? current : next))
  }
  const fade = scrolled ? <span aria-hidden className={stickyFade(isMatch)} /> : null

  if (!isBranch(value)) {
    return (
      <div
        ref={ref}
        data-json-row=""
        data-json-path={path}
        data-match-active={active || undefined}
        className={cn(
          'group flex min-w-0 items-center',
          isMatch && 'rounded-md bg-muted/50',
          active && 'bg-primary/10',
        )}
      >
        <div className="min-w-0 flex-1 overflow-x-auto" onScroll={onRowScroll}>
          <div className="flex w-max min-w-full items-center py-0.5">
            <span className={cn(stickyCluster(isMatch), 'gap-2 py-0.5 pr-2 pl-5')}>
              {name !== null && (
                <HighlightedText
                  text={name}
                  query={searchQuery}
                  active={Boolean(matchKeyAtPath[path])}
                  className={typeColor ?? 'text-foreground'}
                />
              )}
              <JsonTypeIcon value={value} />
              {fade}
            </span>
            <HighlightedText
              text={preview}
              query={searchQuery}
              active={Boolean(matchValueAtPath[path])}
              className={cn('pr-2 whitespace-nowrap', typeColor ?? 'text-foreground')}
            />
          </div>
        </div>
        <CopyJsonButton value={value} />
      </div>
    )
  }

  return (
    <Collapsible open={open} onOpenChange={(next) => setOpen(path, next)}>
      <div
        ref={ref}
        data-json-row=""
        data-json-path={path}
        data-match-active={active || undefined}
        className={cn(
          'group sticky flex min-w-0 items-center border-b border-border/60 bg-background/95 backdrop-blur-sm',
          active && '',
        )}
        style={{
          top: `calc(var(--json-sticky-row-h) * ${stickyDepth})`,
          zIndex: 10 + MAX_STICKY_DEPTH - stickyDepth,
        }}
      >
        <div className="min-w-0 flex-1">
          <BranchContextMenu path={path} value={value}>
            <CollapsibleTrigger
              className={cn(
                'block min-h-(--json-sticky-row-h) w-full overflow-x-auto rounded-md py-0.5 text-left',
                isMatch && 'bg-muted/50',
              )}
              onScroll={onRowScroll}
            >
              <span className="flex w-max min-w-full items-center">
                <span className={cn(stickyCluster(isMatch), 'gap-1 py-0.5 pr-2')}>
                  <ChevronRightIcon
                    className={cn(
                      'size-4 shrink-0 text-muted-foreground transition-transform',
                      open && 'rotate-90',
                    )}
                  />
                  {name !== null && (
                    <HighlightedText
                      text={name}
                      query={searchQuery}
                      active={Boolean(matchKeyAtPath[path])}
                      className={cn('shrink-0', typeColor)}
                    />
                  )}
                  <JsonTypeIcon value={value} />
                  {fade}
                </span>
                <HighlightedText
                  text={preview}
                  query={searchQuery}
                  active={Boolean(matchValueAtPath[path])}
                  className={cn('pr-2 whitespace-nowrap', typeColor ?? 'text-muted-foreground')}
                />
              </span>
            </CollapsibleTrigger>
          </BranchContextMenu>
        </div>
        <CopyJsonButton value={value} />
      </div>
      <CollapsibleContent>
        {open && <JsonChildren path={path} value={value} depth={depth} />}
      </CollapsibleContent>
    </Collapsible>
  )
}