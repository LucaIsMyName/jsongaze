import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useViewer } from '@/store'

export function ThemeToggle({ id }: { id: string }) {
  const theme = useViewer((state) => state.theme)
  const setTheme = useViewer((state) => state.setTheme)

  return (
    <div className="flex items-center justify-between gap-3">
      <Label htmlFor={id} className="font-normal">
        Dark mode
      </Label>
      <Switch
        id={id}
        checked={theme === 'dark'}
        onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
      />
    </div>
  )
}
