import { describe, expect, it, vi } from 'vitest'

import {
  canShareZip,
  createShareProbeFile,
  shareZipFile,
  type ShareNavigator,
} from './share'

function makeFile(): File {
  return new File(['zip'], 'ZZZZZZ.zip', { type: 'application/zip' })
}

function namedError(name: string): Error {
  const error = new Error(name)
  error.name = name
  return error
}

describe('canShareZip', () => {
  it('devuelve false si faltan share o canShare', () => {
    expect(canShareZip(makeFile(), {})).toBe(false)
    expect(canShareZip(makeFile(), { share: vi.fn() })).toBe(false)
    expect(canShareZip(makeFile(), { canShare: vi.fn(() => true) })).toBe(false)
  })

  it('respeta la decisión de canShare y tolera excepciones', () => {
    const allowed: ShareNavigator = {
      share: vi.fn(),
      canShare: vi.fn(() => true),
    }
    const denied: ShareNavigator = {
      share: vi.fn(),
      canShare: vi.fn(() => false),
    }
    const throwing: ShareNavigator = {
      share: vi.fn(),
      canShare: vi.fn(() => {
        throw new Error('no')
      }),
    }

    expect(canShareZip(makeFile(), allowed)).toBe(true)
    expect(canShareZip(makeFile(), denied)).toBe(false)
    expect(canShareZip(makeFile(), throwing)).toBe(false)
  })

  it('crea un archivo de sondeo con extensión y tipo ZIP', () => {
    const probe = createShareProbeFile()
    expect(probe.name).toBe('paquete.zip')
    expect(probe.type).toBe('application/zip')
  })
})

describe('shareZipFile', () => {
  it('comparte el archivo y el asunto, sin campo text', async () => {
    const file = makeFile()
    const share = vi.fn(async () => {})
    const nav: ShareNavigator = {
      canShare: vi.fn(() => true),
      share,
    }

    const outcome = await shareZipFile(file, 'BARLET - ZZZZZZ', nav)

    expect(outcome).toBe('shared')
    expect(share).toHaveBeenCalledTimes(1)
    expect(share).toHaveBeenCalledWith({
      files: [file],
      title: 'BARLET - ZZZZZZ',
    })
  })

  it('trata AbortError como cancelación sin error visible', async () => {
    const nav: ShareNavigator = {
      canShare: () => true,
      share: async () => {
        throw namedError('AbortError')
      },
    }

    await expect(shareZipFile(makeFile(), 'Asunto', nav)).resolves.toBe(
      'cancelled',
    )
  })

  it('trata NotAllowedError como «vuelve a tocar Compartir»', async () => {
    const nav: ShareNavigator = {
      canShare: () => true,
      share: async () => {
        throw namedError('NotAllowedError')
      },
    }

    await expect(shareZipFile(makeFile(), 'Asunto', nav)).resolves.toBe(
      'not-allowed',
    )
  })

  it('devuelve unsupported si canShare niega el archivo y no llama a share', async () => {
    const share = vi.fn(async () => {})
    const nav: ShareNavigator = {
      canShare: () => false,
      share,
    }

    await expect(shareZipFile(makeFile(), 'Asunto', nav)).resolves.toBe(
      'unsupported',
    )
    expect(share).not.toHaveBeenCalled()
  })

  it('devuelve error ante un fallo distinto', async () => {
    const nav: ShareNavigator = {
      canShare: () => true,
      share: async () => {
        throw namedError('DataError')
      },
    }

    await expect(shareZipFile(makeFile(), 'Asunto', nav)).resolves.toBe('error')
  })
})
