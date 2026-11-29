import { useState } from 'react'
import { ChevronUpIcon, XIcon } from 'lucide-react'
import { DownloadJsonButton } from '@/components/download-json-button'
import { JsonFileSelect } from '@/components/json-file-select'
import { JsonSearchField, JsonSearchFilters } from '@/components/json-search-bar'
import { SyntaxColorsToggle } from '@/components/syntax-colors-toggle'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useViewer } from '@/store'

export function MobileNav({ treesDisabled }: { treesDisabled: boolean }) {
  const [open, setOpen] = useState(false)
  const importedMeta = useViewer((state) => state.importedMeta)
  const searchQuery = useViewer((state) => state.searchQuery)
  const matchCount = useViewer((state) => state.matchCount)
  const error = useViewer((state) => state.error)
  const expandAll = useViewer((state) => state.expandAll)
  const collapseAll = useViewer((state) => state.collapseAll)
  const fileName = importedMeta?.displayName ?? 'No file'
  const summary = searchQuery
    ? `${matchCount} ${matchCount === 1 ? 'match' : 'matches'}`
    : fileName

  const closeAfter = (action: () => void) => {
    action()
    setOpen(false)
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <div className="border-t bg-background pb-[env(safe-area-inset-bottom)]">
        <SheetTrigger className="flex h-14 w-full items-center gap-3 px-4 text-left">
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">Menu</span>
            <span className="block truncate text-xs text-muted-foreground">{summary}</span>
          </span>
          <ChevronUpIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
        </SheetTrigger>
      </div>
      <SheetContent>
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-muted" />
        <SheetHeader>
          <div className="min-w-0">
            <SheetTitle>jsongaze</SheetTitle>
            <SheetDescription className="truncate">{fileName}</SheetDescription>
          </div>
          <SheetClose
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg hover:bg-muted"
            aria-label="Close menu"
          >
            <XIcon className="size-4" aria-hidden />
          </SheetClose>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 pt-4">
          {error ? <p className="text-sm text-destructive">{error}</p> : null}
          <section className="flex flex-col gap-2">
            <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Open JSON
            </h2>
            <JsonFileSelect
              variant="sheet"
              onDone={() => {
                if (!useViewer.getState().error) setOpen(false)
              }}
            />
          </section>
          <section className="flex flex-col gap-3 rounded-lg border bg-card p-3 text-card-foreground">
            <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Search
            </h2>
            <JsonSearchField disabled={treesDisabled} onCommit={() => setOpen(false)} />
            <JsonSearchFilters disabled={treesDisabled} />
          </section>
          <section className="flex flex-col gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full"
              disabled={treesDisabled}
              onClick={() => closeAfter(expandAll)}
            >
              Open all trees
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full"
              disabled={treesDisabled}
              onClick={() => closeAfter(collapseAll)}
            >
              Close all trees
            </Button>
            <DownloadJsonButton
              disabled={treesDisabled}
              className="h-11"
              onDone={() => setOpen(false)}
            />
          </section>
          <section className="flex flex-col gap-3 border-t pt-4">
            <SyntaxColorsToggle id="mobile-syntax-colors" />
            <ThemeToggle id="mobile-theme" />
          </section>
        </div>
      </SheetContent>
    </Sheet>
  )
}
