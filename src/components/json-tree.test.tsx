import { act, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import types from '../../testfile/types.json?raw'
import { JsonNode } from './json-tree'
import { useViewer } from '@/store'

describe('JsonNode', () => {
  beforeEach(async () => {
    localStorage.clear()
    await useViewer.getState().importJsonFile(new File([types], 'types.json', { type: 'application/json' }))
    useViewer.getState().setSyntaxHighlight(true)
  })

  it('shows strings, numbers, null, and array previews', () => {
    render(<JsonNode name={null} value={useViewer.getState().document} path="$" />)
    expect(screen.getByText('"hello"')).toBeTruthy()
    expect(screen.getByText('3')).toBeTruthy()
    expect(screen.getByText('null')).toBeTruthy()
    expect(screen.getByText('4 items')).toBeTruthy()
  })

  it('drops the string color when syntax colors are off', () => {
    const { container } = render(<JsonNode name={null} value={useViewer.getState().document} path="$" />)
    expect(container.querySelector('.text-json-string')).not.toBeNull()

    act(() => {
      useViewer.getState().setSyntaxHighlight(false)
    })

    expect(container.querySelector('.text-json-string')).toBeNull()
  })
})
