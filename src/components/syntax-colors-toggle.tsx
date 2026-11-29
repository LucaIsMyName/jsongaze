import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { useViewer } from '@/store'

export function SyntaxColorsToggle({ id }: { id: string }) {
  const syntaxHighlight = useViewer((state) => state.syntaxHighlight)
  const setSyntaxHighlight = useViewer((state) => state.setSyntaxHighlight)

  return (
    <div className="flex items-center gap-3">
      <Checkbox
        id={id}
        checked={syntaxHighlight}
        onCheckedChange={(checked) => setSyntaxHighlight(checked === true)}
      />
      <Label htmlFor={id} className="font-normal">
        Syntax colors
      </Label>
    </div>
  )
}
