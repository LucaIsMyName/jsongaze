type HighlightedTextProps = {
  text: string
  query: string
  active: boolean
  className?: string
}

export function HighlightedText({ text, query, active, className }: HighlightedTextProps) {
  if (!active || !query.trim()) {
    return <span className={className}>{text}</span>
  }

  const q = query.trim()
  const lower = text.toLowerCase()
  const needle = q.toLowerCase()
  const parts: { text: string; hit: boolean }[] = []
  let start = 0

  while (start < text.length) {
    const index = lower.indexOf(needle, start)
    if (index === -1) {
      parts.push({ text: text.slice(start), hit: false })
      break
    }
    if (index > start) parts.push({ text: text.slice(start, index), hit: false })
    parts.push({ text: text.slice(index, index + q.length), hit: true })
    start = index + q.length
  }

  return (
    <span className={className}>
      {parts.map((part, i) =>
        part.hit ? (
          <mark key={i} className="rounded-sm bg-yellow-200/80 px-0.5 text-foreground dark:bg-yellow-500/35">
            {part.text}
          </mark>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </span>
  )
}