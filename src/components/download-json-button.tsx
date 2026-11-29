import { useState } from 'react'
import { DownloadIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  downloadJson,
  jsonDownloadName,
  jsonDownloadText,
  type JsonDownloadMode,
} from '@/lib/download-json'
import { cn } from 'cn'
import { useViewer } from '@/store'

const MODES: { mode: JsonDownloadMode; label: string; hint: string }[] = [
  { mode: 'parsed', label: 'Parsed', hint: 'Indented' },
  { mode: 'stringified', label: 'Stringified', hint: 'One line' },
]

export function DownloadJsonButton({
  disabled,
  className,
  onDone,
}: {
  disabled: boolean
  className?: string
  onDone?: () => void
}) {
  const document = useViewer((state) => state.document)
  const displayName = useViewer((state) => state.importedMeta?.displayName)
  const [open, setOpen] = useState(false)

  const choose = (mode: JsonDownloadMode) => {
    if (document == null) return
    const text = jsonDownloadText(document, mode)
    if (text === undefined) return
    downloadJson(text, jsonDownloadName(displayName))
    setOpen(false)
    onDone?.()
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" className={cn('w-full', className)} disabled={disabled}>
          <DownloadIcon aria-hidden />
          Download JSON
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56">
        <p className="px-1 text-xs font-medium text-muted-foreground">Download as</p>
        {MODES.map((option) => (
          <Button
            key={option.mode}
            type="button"
            variant="outline"
            className="h-8 w-full justify-between"
            onClick={() => choose(option.mode)}
          >
            {option.label}
            <span className="text-xs font-normal text-muted-foreground">{option.hint}</span>
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  )
}
