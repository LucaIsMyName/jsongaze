import { useEffect, useRef, useState, type MouseEvent, type ReactNode, type UIEvent } from 'react'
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
import { childPath, pointerPrefixes, previewValue, ROOT_PATH } from '@/lib/json-search'
import { useViewer } from '@/store'

const MAX_STICKY_DEPTH = 8

type JsonNodeProps = {
  name: string | null
  value: unknown
  path: string
  depth?: number
}

function isBranch(value: unknown): value is Record<string, unknown> | unknown[] {
  return typeof value === 'object' && value !== null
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

function shownWhenFiltering(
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

function childEntries(parent: string, value: Record<string, unknown> | unknown[]) {
  if (Array.isArray(value)) {
    return value.map((item, index) => ({
      key: String(index),
      path: childPath(parent, String(index)),
      value: item,
    }))
  }
  return Object.keys(value).map((key) => ({
    key,
    path: childPath(parent, key),
    value: value[key],
  }))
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

export function JsonNode({ name, value, path, depth = 0 }: JsonNodeProps) {
  const open = useViewer((state) => state.expanded[path] ?? path === ROOT_PATH)
  const setOpen = useViewer((state) => state.setOpen)
  const searchQuery = useViewer((state) => state.searchQuery)
  const matchesOnly = useViewer((state) => state.matchesOnly)
  const matchPaths = useViewer((state) => state.matchPaths)
  const matchKeyAtPath = useViewer((state) => state.matchKeyAtPath)
  const matchValueAtPath = useViewer((state) => state.matchValueAtPath)
  const matchVisiblePaths = useViewer((state) => state.matchVisiblePaths)
  const { active, ref } = useMatchRow(path)
  const syntaxHighlight = useViewer((state) => state.syntaxHighlight)
  const typeColor = syntaxHighlight ? typeColorClass(value) : null
  const stickyDepth = Math.min(depth, MAX_STICKY_DEPTH)
  const isMatch = Boolean(matchPaths[path])
  const preview = previewValue(value)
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
        {open && (
          <div className="ml-2 border-l border-border pl-2">
            {childEntries(path, value)
              .filter(
                (child) =>
                  !matchesOnly ||
                  !searchQuery ||
                  shownWhenFiltering(child.path, matchPaths, matchVisiblePaths),
              )
              .map((child) => (
                <JsonNode
                  key={child.path}
                  name={child.key}
                  value={child.value}
                  path={child.path}
                  depth={depth + 1}
                />
              ))}
          </div>
        )}
      </CollapsibleContent>
    </Collapsible>
  )
}