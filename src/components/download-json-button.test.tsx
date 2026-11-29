import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import types from '../../testfile/types.json?raw'
import { DownloadJsonButton } from './download-json-button'
import { useViewer } from '@/store'

describe('DownloadJsonButton', () => {
  beforeEach(async () => {
    localStorage.clear()
    await useViewer.getState().importJsonFile(new File([types], 'types.json', { type: 'application/json' }))
  })

  it('downloads parsed and stringified JSON', async () => {
    const blobs: Blob[] = []
    vi.spyOn(URL, 'createObjectURL').mockImplementation((value) => {
      blobs.push(value as Blob)
      return 'blob:json'
    })
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const downloads: string[] = []
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push(this.download)
    })
    const onDone = vi.fn()

    render(<DownloadJsonButton disabled={false} onDone={onDone} />)
    const document = useViewer.getState().document

    fireEvent.click(screen.getByRole('button', { name: 'Download JSON' }))
    fireEvent.click(screen.getByRole('button', { name: /^Parsed/ }))

    expect(downloads).toEqual(['types.json'])
    expect(await blobs[0]?.text()).toBe(JSON.stringify(document, null, 2))
    expect(onDone).toHaveBeenCalledOnce()

    fireEvent.click(screen.getByRole('button', { name: 'Download JSON' }))
    fireEvent.click(screen.getByRole('button', { name: /^Stringified/ }))

    expect(downloads).toEqual(['types.json', 'types.json'])
    expect(await blobs[1]?.text()).toBe(JSON.stringify(document))
    expect(onDone).toHaveBeenCalledTimes(2)
  })

  it('disables the trigger when there is no document to download', () => {
    render(<DownloadJsonButton disabled />)
    expect(screen.getByRole('button', { name: 'Download JSON' })).toHaveProperty('disabled', true)
  })
})
