import { parse, type ParseError } from 'jsonc-parser'

export function parseJsonDocument(text: string): unknown {
  try {
    return JSON.parse(text) as unknown
  } catch {
    return parseJsonc(text)
  }
}

function parseJsonc(text: string): unknown {
  const errors: ParseError[] = []
  const document = parse(text, errors, { allowTrailingComma: true }) as unknown
  if (errors.length > 0) throw new Error('Invalid JSON')
  return document
}
