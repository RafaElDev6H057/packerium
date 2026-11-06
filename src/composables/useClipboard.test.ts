// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'

import { copyTextToClipboard, useClipboard } from './useClipboard'

function mockClipboard(writeText: (text: string) => Promise<void>): void {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  })
}

function mockExecCommand(result: boolean): ReturnType<typeof vi.fn> {
  const execCommand = vi.fn().mockReturnValue(result)
  Object.defineProperty(document, 'execCommand', {
    configurable: true,
    value: execCommand,
  })
  return execCommand
}

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('copyTextToClipboard', () => {
  it('usa navigator.clipboard cuando está disponible', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    mockClipboard(writeText)

    await expect(copyTextToClipboard('ZZZZZZ')).resolves.toBe(true)
    expect(writeText).toHaveBeenCalledWith('ZZZZZZ')
  })

  it('usa el respaldo con textarea si la API falla', async () => {
    mockClipboard(vi.fn().mockRejectedValue(new Error('sin permiso')))
    const execCommand = mockExecCommand(true)

    await expect(copyTextToClipboard('ZZZZZZ')).resolves.toBe(true)
    expect(execCommand).toHaveBeenCalledWith('copy')
    expect(document.querySelector('textarea')).toBeNull()
  })

  it('devuelve false si ambos métodos fallan', async () => {
    mockClipboard(vi.fn().mockRejectedValue(new Error('sin permiso')))
    mockExecCommand(false)

    await expect(copyTextToClipboard('ZZZZZZ')).resolves.toBe(false)
  })
})

describe('useClipboard', () => {
  it('marca la clave copiada y la limpia después del retraso', async () => {
    vi.useFakeTimers()
    mockClipboard(vi.fn().mockResolvedValue(undefined))
    const clipboard = useClipboard({ resetDelay: 100 })

    await clipboard.copy('ZZZZZZ', 'sufijo')

    expect(clipboard.copiedKey.value).toBe('sufijo')
    expect(clipboard.copied.value).toBe(true)
    expect(clipboard.error.value).toBeNull()

    vi.advanceTimersByTime(100)

    expect(clipboard.copiedKey.value).toBeNull()
    expect(clipboard.copied.value).toBe(false)
  })

  it('expone un mensaje claro cuando no se puede copiar', async () => {
    mockClipboard(vi.fn().mockRejectedValue(new Error('sin permiso')))
    mockExecCommand(false)
    const clipboard = useClipboard()

    await clipboard.copy('ZZZZZZ', 'sufijo')

    expect(clipboard.copiedKey.value).toBeNull()
    expect(clipboard.error.value).toContain('No se pudo copiar')
  })
})
