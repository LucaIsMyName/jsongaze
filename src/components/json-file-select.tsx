import { useRef } from 'react'
import { useViewer } from '@/store'

export function JsonFileSelect() {
  const importedMeta = useViewer((state) => state.importedMeta)
  const importJsonFile = useViewer((state) => state.importJsonFile)
  const inputRef = useRef<HTMLInputElement>(null)
  const fileName = importedMeta?.displayName ?? 'No file'

  const onFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    await importJsonFile(file)
  }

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
      <span className="max-w-64 truncate text-sm text-muted-foreground" title={fileName}>
        {fileName}
      </span>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center justify-center rounded-md border border-input bg-background px-3 py-1.5 text-sm hover:bg-muted"
      >
        Open JSON
      </button>
    </>
  )
}
