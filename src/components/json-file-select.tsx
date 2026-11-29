import { useRef } from 'react'
import { FolderOpenIcon } from 'lucide-react'
import { useViewer } from '@/store'

export function JsonFileSelect({
  variant = 'toolbar',
  compact = false,
  onDone,
}: {
  variant?: 'toolbar' | 'sheet'
  compact?: boolean
  onDone?: () => void
}) {
  const importedMeta = useViewer((state) => state.importedMeta)
  const importJsonFile = useViewer((state) => state.importJsonFile)
  const inputRef = useRef<HTMLInputElement>(null)
  const fileName = importedMeta?.displayName ?? 'No file'

  const onFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    await importJsonFile(file)
    onDone?.()
  }

  const openPicker = () => inputRef.current?.click()

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept=".json,application/json"
        className="sr-only"
        tabIndex={-1}
        onChange={(event) => void onFileChange(event)}
      />
      {variant === 'sheet' ? (
        <div className="flex flex-col gap-2">
          <p className="truncate text-sm text-muted-foreground" title={fileName}>
            {fileName}
          </p>
          <button
            type="button"
            onClick={openPicker}
            className={
              compact
                ? 'inline-flex h-8 w-full items-center justify-start gap-1.5 rounded-lg border border-input bg-background px-2.5 text-sm hover:bg-muted'
                : 'inline-flex h-11 w-full items-center justify-center rounded-lg border border-input bg-background px-3 text-sm hover:bg-muted'
            }
          >
            {compact ? <FolderOpenIcon className="size-4" aria-hidden /> : null}
            Open JSON
          </button>
        </div>
      ) : (
        <>
          <span className="max-w-64 truncate text-sm text-muted-foreground" title={fileName}>
            {fileName}
          </span>
          <button
            type="button"
            onClick={openPicker}
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-3 py-1.5 text-sm hover:bg-muted"
          >
            Open JSON
          </button>
        </>
      )}
    </>
  )
}
