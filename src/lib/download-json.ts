export type JsonDownloadMode = 'parsed' | 'stringified'

export function jsonDownloadText(document: unknown, mode: JsonDownloadMode) {
  return mode === 'parsed' ? JSON.stringify(document, null, 2) : JSON.stringify(document)
}

export function jsonDownloadName(displayName: string | undefined) {
  const base = displayName?.replace(/\.[^.]+$/, '') || 'document'
  return `${base}.json`
}

export function downloadJson(text: string, filename: string) {
  const blob = new Blob([text], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
