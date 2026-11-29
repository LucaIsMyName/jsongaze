import { useEffect, useState } from 'react'
import { JsonFileSelect } from '@/components/json-file-select'
import { MobileNav } from '@/components/mobile-nav'
import { JsonSearchBar } from '@/components/json-search-bar'
import { JsonNode } from '@/components/json-tree'
import { useMediaQuery } from '@/lib/use-media-query'
import { useViewer } from '@/store'

function isFileDrag(event: React.DragEvent) {
  return Array.from(event.dataTransfer.types).includes('Files')
}

export default function App() {
  const importedMeta = useViewer((state) => state.importedMeta)
  const filesReady = useViewer((state) => state.filesReady)
  const status = useViewer((state) => state.status)
  const error = useViewer((state) => state.error)
  const document = useViewer((state) => state.document)
  const loadFiles = useViewer((state) => state.loadFiles)
  const importJsonFile = useViewer((state) => state.importJsonFile)
  const expandAll = useViewer((state) => state.expandAll)
  const collapseAll = useViewer((state) => state.collapseAll)
  const [dragDepth, setDragDepth] = useState(0)
  const mobile = useMediaQuery('(max-width: 767px)')
  const treesDisabled = status !== 'ready' || document == null
  const draggingFile = dragDepth > 0

  useEffect(() => {
    void loadFiles()
  }, [loadFiles])

  const showEmptyHint = filesReady && importedMeta === null && status === 'idle'

  const onDragEnter = (event: React.DragEvent) => {
    if (!isFileDrag(event)) return
    event.preventDefault()
    setDragDepth((depth) => depth + 1)
  }

  const onDragOver = (event: React.DragEvent) => {
    if (!isFileDrag(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
  }

  const onDragLeave = (event: React.DragEvent) => {
    if (!isFileDrag(event)) return
    event.preventDefault()
    setDragDepth((depth) => Math.max(0, depth - 1))
  }

  const onDrop = (event: React.DragEvent) => {
    if (!isFileDrag(event)) return
    event.preventDefault()
    setDragDepth(0)
    const file = event.dataTransfer.files[0]
    if (file) void importJsonFile(file)
  }

  return (
    <div
      className="relative flex h-svh flex-col bg-background font-sans text-foreground"
      onDragEnter={onDragEnter}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {mobile ? (
        <header className="flex items-center border-b px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
          <h1 className="text-sm font-medium">jsongaze</h1>
        </header>
      ) : (
        <header className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
          <h1 className="text-sm font-medium">jsongaze</h1>
          <JsonFileSelect />
          <JsonSearchBar disabled={treesDisabled} />
          <div className="ml-auto flex gap-2">
            <button
              type="button"
              disabled={treesDisabled}
              onClick={expandAll}
              className="inline-flex items-center justify-center rounded-md border border-input bg-background px-3 py-1.5 text-sm hover:bg-muted disabled:pointer-events-none disabled:opacity-50"
            >
              Open all trees
            </button>
            <button
              type="button"
              disabled={treesDisabled}
              onClick={collapseAll}
              className="inline-flex items-center justify-center rounded-md border border-input bg-background px-3 py-1.5 text-sm hover:bg-muted disabled:pointer-events-none disabled:opacity-50"
            >
              Close all trees
            </button>
          </div>
        </header>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="p-4 font-mono text-sm">
          {showEmptyHint && (
            <p className="text-muted-foreground">
              Drop a JSON file anywhere, or use <strong className="font-medium">Open JSON</strong>.
            </p>
          )}
          {status === 'loading' && <p className="text-muted-foreground">Loading…</p>}
          {error ? <p className="mb-2 text-sm text-destructive">{error}</p> : null}
          {status === 'ready' && <JsonNode name={null} value={document} path="$" depth={0} />}
        </div>
      </div>
      {mobile ? <MobileNav treesDisabled={treesDisabled} /> : null}
      {draggingFile ? (
        <div className="pointer-events-none fixed inset-0 z-[60] flex items-center justify-center bg-background/80">
          <p className="rounded-lg border border-dashed border-foreground/40 px-6 py-4 text-sm">
            Drop JSON to open
          </p>
        </div>
      ) : null}
    </div>
  )
}
