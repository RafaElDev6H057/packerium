import { describe, expect, it, vi } from 'vitest'

import {
  A4_HEIGHT_PT,
  A4_WIDTH_PT,
  PDF_PAGE_MARGIN_PT,
} from '@/config/imageToPdf'
import {
  ImageConversionError,
  computePagePlacement,
  computeTargetSize,
  conversionUnavailableReason,
  convertImagesToPdf,
  isConvertibleImage,
  type ImageToPdfDependencies,
  type PdfPagePlacement,
  type PreparedImage,
} from './imageToPdf'

/** Archivo ficticio: el contenido no importa para la lógica pura. */
function makeFile(name: string, type: string): File {
  return new File([new Uint8Array(4)], name, { type })
}

function makePreparedImage(
  width: number,
  height: number,
  release: () => void,
): PreparedImage {
  return {
    width,
    height,
    jpegBytes: new Uint8Array([1, 2, 3]),
    release,
  }
}

describe('detección de imágenes convertibles', () => {
  it('acepta JPEG y PNG por MIME o por extensión', () => {
    expect(
      isConvertibleImage({
        kind: 'image',
        mimeType: 'image/jpeg',
        extension: 'jpg',
        isHeic: false,
      }),
    ).toBe(true)
    expect(
      isConvertibleImage({
        kind: 'image',
        mimeType: '',
        extension: 'png',
        isHeic: false,
      }),
    ).toBe(true)
  })

  it('rechaza HEIC y otros formatos con un motivo claro', () => {
    const heic = {
      kind: 'image' as const,
      mimeType: 'image/heic',
      extension: 'heic',
      isHeic: true,
    }
    const webp = {
      kind: 'image' as const,
      mimeType: 'image/webp',
      extension: 'webp',
      isHeic: false,
    }

    expect(isConvertibleImage(heic)).toBe(false)
    expect(conversionUnavailableReason(heic)).toContain('HEIC')
    expect(isConvertibleImage(webp)).toBe(false)
    expect(conversionUnavailableReason(webp)).toContain('JPEG y PNG')
    expect(
      conversionUnavailableReason({
        kind: 'pdf',
        mimeType: 'application/pdf',
        extension: 'pdf',
        isHeic: false,
      }),
    ).toBeNull()
  })
})

describe('computeTargetSize', () => {
  it('no amplía imágenes cuyo lado largo no supera el máximo', () => {
    expect(computeTargetSize(1000, 500, 2000)).toEqual({
      width: 1000,
      height: 500,
    })
    expect(computeTargetSize(2000, 1000, 2000)).toEqual({
      width: 2000,
      height: 1000,
    })
  })

  it('reduce de forma proporcional cuando el lado largo se pasa', () => {
    expect(computeTargetSize(4000, 3000, 2000)).toEqual({
      width: 2000,
      height: 1500,
    })
    expect(computeTargetSize(3000, 4000, 2000)).toEqual({
      width: 1500,
      height: 2000,
    })
  })

  it('deja el lado largo exactamente en el máximo', () => {
    const result = computeTargetSize(5001, 1000, 2000)
    expect(Math.max(result.width, result.height)).toBe(2000)
    expect(result.height).toBeGreaterThan(0)
  })

  it('devuelve 0 × 0 ante dimensiones inválidas', () => {
    expect(computeTargetSize(0, 100, 2000)).toEqual({ width: 0, height: 0 })
    expect(computeTargetSize(-5, 100, 2000)).toEqual({ width: 0, height: 0 })
    expect(computeTargetSize(Number.NaN, 100, 2000)).toEqual({
      width: 0,
      height: 0,
    })
    expect(computeTargetSize(100, 100, 0)).toEqual({ width: 0, height: 0 })
  })
})

describe('computePagePlacement', () => {
  it('usa una página vertical y centra una imagen vertical', () => {
    const placement = computePagePlacement(1000, 1400)

    expect(placement.pageWidth).toBe(A4_WIDTH_PT)
    expect(placement.pageHeight).toBe(A4_HEIGHT_PT)
    expect(placement.width).toBeLessThanOrEqual(
      A4_WIDTH_PT - PDF_PAGE_MARGIN_PT * 2,
    )
    expect(placement.height).toBeLessThanOrEqual(
      A4_HEIGHT_PT - PDF_PAGE_MARGIN_PT * 2,
    )
    expect(placement.x).toBeCloseTo(
      (placement.pageWidth - placement.width) / 2,
      5,
    )
    expect(placement.y).toBeCloseTo(
      (placement.pageHeight - placement.height) / 2,
      5,
    )
    expect(placement.x).toBeCloseTo(PDF_PAGE_MARGIN_PT, 5)
  })

  it('usa una página horizontal para una imagen horizontal', () => {
    const placement = computePagePlacement(2000, 1000)

    expect(placement.pageWidth).toBe(A4_HEIGHT_PT)
    expect(placement.pageHeight).toBe(A4_WIDTH_PT)
    expect(placement.width).toBeLessThanOrEqual(
      placement.pageWidth - PDF_PAGE_MARGIN_PT * 2,
    )
    expect(placement.height).toBeLessThanOrEqual(
      placement.pageHeight - PDF_PAGE_MARGIN_PT * 2,
    )
    expect(placement.width / placement.height).toBeCloseTo(2, 5)
    expect(placement.y).toBeCloseTo(
      (placement.pageHeight - placement.height) / 2,
      5,
    )
  })

  it('respeta el margen por los cuatro lados', () => {
    const placement = computePagePlacement(3000, 2000)
    const margin = PDF_PAGE_MARGIN_PT

    expect(placement.x).toBeGreaterThanOrEqual(margin - 0.0001)
    expect(placement.y).toBeGreaterThanOrEqual(margin - 0.0001)
    expect(placement.x + placement.width).toBeLessThanOrEqual(
      placement.pageWidth - margin + 0.0001,
    )
    expect(placement.y + placement.height).toBeLessThanOrEqual(
      placement.pageHeight - margin + 0.0001,
    )
  })
})

describe('convertImagesToPdf', () => {
  it('crea una página por imagen, centra cada una y libera los recursos', async () => {
    const releaseFirst = vi.fn()
    const releaseSecond = vi.fn()
    const pages: PdfPagePlacement[] = []

    const deps: ImageToPdfDependencies = {
      prepareImage: vi
        .fn<ImageToPdfDependencies['prepareImage']>()
        .mockResolvedValueOnce(makePreparedImage(1000, 1400, releaseFirst))
        .mockResolvedValueOnce(makePreparedImage(2000, 1000, releaseSecond)),
      createPdfWriter: vi.fn(async () => ({
        async addImagePage(_bytes: Uint8Array, placement: PdfPagePlacement) {
          pages.push(placement)
        },
        async save() {
          return new Uint8Array([37, 80, 68, 70])
        },
      })),
    }

    const blob = await convertImagesToPdf(
      [
        makeFile('remision.jpg', 'image/jpeg'),
        makeFile('oc.png', 'image/png'),
      ],
      deps,
    )

    expect(blob.type).toBe('application/pdf')
    expect(await blob.arrayBuffer()).toEqual(
      new Uint8Array([37, 80, 68, 70]).buffer,
    )
    expect(pages).toHaveLength(2)
    expect(pages[0]?.pageWidth).toBe(A4_WIDTH_PT)
    expect(pages[1]?.pageWidth).toBe(A4_HEIGHT_PT)
    expect(deps.prepareImage).toHaveBeenCalledTimes(2)
    expect(releaseFirst).toHaveBeenCalledTimes(1)
    expect(releaseSecond).toHaveBeenCalledTimes(1)
  })

  it('libera las imágenes ya preparadas cuando una posterior falla', async () => {
    const releaseFirst = vi.fn()

    const deps: ImageToPdfDependencies = {
      prepareImage: vi
        .fn<ImageToPdfDependencies['prepareImage']>()
        .mockResolvedValueOnce(makePreparedImage(100, 100, releaseFirst))
        .mockRejectedValueOnce(
          new ImageConversionError('decode', 'No se pudo decodificar.'),
        ),
      createPdfWriter: vi.fn(async () => ({
        async addImagePage() {},
        async save() {
          return new Uint8Array()
        },
      })),
    }

    await expect(
      convertImagesToPdf(
        [
          makeFile('a.jpg', 'image/jpeg'),
          makeFile('b.jpg', 'image/jpeg'),
        ],
        deps,
      ),
    ).rejects.toMatchObject({ code: 'decode' })
    expect(releaseFirst).toHaveBeenCalledTimes(1)
  })

  it('rechaza una lista vacía con un mensaje en español', async () => {
    const deps: ImageToPdfDependencies = {
      prepareImage: vi.fn<ImageToPdfDependencies['prepareImage']>(),
      createPdfWriter: vi.fn(),
    }

    await expect(convertImagesToPdf([], deps)).rejects.toMatchObject({
      code: 'empty',
      message: 'No hay imágenes para convertir a PDF.',
    })
  })

  it('convierte un fallo al crear el escritor en un error controlado', async () => {
    const deps: ImageToPdfDependencies = {
      prepareImage: vi.fn<ImageToPdfDependencies['prepareImage']>(),
      createPdfWriter: vi.fn(async () => {
        throw new Error('sin pdf-lib')
      }),
    }

    await expect(
      convertImagesToPdf([makeFile('a.jpg', 'image/jpeg')], deps),
    ).rejects.toMatchObject({ code: 'pdf' })
  })
})
