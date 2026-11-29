import { CurlyBraces, FoldVerticalIcon, UnfoldVerticalIcon } from 'lucide-react'
import { DownloadJsonButton } from '@/components/download-json-button'
import { JsonFileSelect } from '@/components/json-file-select'
import { JsonSearchField, JsonSearchFilters } from '@/components/json-search-bar'
import { SyntaxColorsToggle } from '@/components/syntax-colors-toggle'
import { ThemeToggle } from '@/components/theme-toggle'
import { Button } from '@/components/ui/button'
import { useViewer } from '@/store'

function SectionTitle({ children }: { children: string }) {
  return (
    <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{children}</h2>
  )
}

export function DesktopSidebar({ treesDisabled }: { treesDisabled: boolean }) {
  const expandAll = useViewer((state) => state.expandAll)
  const collapseAll = useViewer((state) => state.collapseAll)

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground">
      <div className="border-b px-4 py-3 flex gap-1 items-center">
        <CurlyBraces className="size-3.5" />
        <h1 className="text-sm font-medium font-mono">jsongaze</h1>
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-4">
        <section className="flex flex-col gap-2">
          <SectionTitle>Open JSON</SectionTitle>
          <JsonFileSelect variant="sheet" compact />
        </section>
        <section className="flex flex-col gap-3 rounded-lg border bg-card p-3 text-card-foreground">
          <SectionTitle>Search</SectionTitle>
          <JsonSearchField compact disabled={treesDisabled} />
          <JsonSearchFilters compact disabled={treesDisabled} />
        </section>
        <section className="flex flex-col gap-2 border-t pt-4">
          <Button
            type="button"
            variant="outline"
            className="h-8 w-full justify-start"
            disabled={treesDisabled}
            onClick={expandAll}
          >
            <UnfoldVerticalIcon aria-hidden />
            Open all trees
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-8 w-full justify-start"
            disabled={treesDisabled}
            onClick={collapseAll}
          >
            <FoldVerticalIcon aria-hidden />
            Close all trees
          </Button>
          <DownloadJsonButton disabled={treesDisabled} className="h-8 justify-start" />
        </section>
      </div>
      <div className="flex flex-col gap-3 border-t px-4 py-3">
        <SyntaxColorsToggle id="desktop-syntax-colors" />
        <ThemeToggle id="desktop-theme" />
      </div>
    </aside>
  )
}
