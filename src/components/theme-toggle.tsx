import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { useViewer } from '@/store'

export function ThemeToggle({ id }: { id: string }) {
  const theme = useViewer((state) => state.theme)
  const setTheme = useViewer((state) => state.setTheme)

  return (
    <div className="flex items-center gap-3">
      <Checkbox
        id={id}
        checked={theme === 'dark'}
        onCheckedChange={(checked) => setTheme(checked === true ? 'dark' : 'light')}
      />
      <Label htmlFor={id} className="font-normal">
        Dark mode
      </Label>
    </div>
  )
}
