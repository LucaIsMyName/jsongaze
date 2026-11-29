import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useViewer } from '@/store'

export function SyntaxColorsToggle({ id }: { id: string }) {
  const syntaxHighlight = useViewer((state) => state.syntaxHighlight)
  const setSyntaxHighlight = useViewer((state) => state.setSyntaxHighlight)

  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id} className="font-normal">
        Syntax colors
      </Label>
      <Switch id={id} checked={syntaxHighlight} onCheckedChange={setSyntaxHighlight} />
    </div>
  )
}
