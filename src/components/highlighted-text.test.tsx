import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { HighlightedText } from './highlighted-text'

describe('HighlightedText', () => {
  it('wraps the matched slice in a mark', () => {
    const { container } = render(<HighlightedText text="Hello world" query="world" active />)
    const mark = container.querySelector('mark')
    expect(mark?.textContent).toBe('world')
    expect(container.textContent).toBe('Hello world')
  })

  it('does not highlight an inactive node', () => {
    const { container } = render(
      <HighlightedText text="Hello world" query="world" active={false} />,
    )
    expect(container.querySelector('mark')).toBeNull()
    expect(container.textContent).toBe('Hello world')
  })
})
