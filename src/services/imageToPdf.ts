import {
  A4_HEIGHT_PT,
  A4_WIDTH_PT,
  CONVERTIBLE_IMAGE_EXTENSIONS,
  CONVERTIBLE_IMAGE_MIME_TYPES,
  PDF_MIME_TYPE,
  PDF_PAGE_MARGIN_PT,
} from '@/config/imageToPdf'
import type { WorkFile } from '@/types/workspace'

/**
 * Lógica de la conversión imagen → PDF (Hito 6).
 *
 * Este archivo no toca el DOM ni `pdf-lib`: recibe las dependencias necesarias
 * (`prepareImage` y `createPdfWriter`) para que se pueda probar con dobles.
 * El adaptador de navegador vive en `imageToPdfBrowser.ts`.
 */

/** Códigos de error para que la interfaz pueda dar mensajes claros. */
export type ImageConversionErrorCode =
  | 'empty'
  | 'unsupported'
  | 'heic'
  | 'decode'
  | 'memory'
  | 'pdf'

/** Error controlado de la conversión, siempre con mensaje en español. */
export class ImageConversionError extends Error {
  readonly code: ImageConversionErrorCode

  constructor(code: ImageConversionErrorCode, message: string) {
    super(message)
    this.name = 'ImageConversionError'
    this.code = code
  }
}

/** Imagen ya decodificada y exportada como JPEG, lista para el PDF. */
export interface PreparedImage {
  width: number
  height: number
  jpegBytes: Uint8Array
  /** Libera bitmap/canvas. Debe llamarse siempre, incluso si algo falla. */
  release(): void
}

/** Colocación de una imagen dentro de su página A4. */
export interface PdfPagePlacement {
  pageWidth: number
  pageHeight: number
  x: number
  y: number
  width: number
  height: number
}

/** Escritor de PDF mínimo; el adaptador lo implementa con `pdf-lib`. */
export interface PdfWriter {
  addImagePage(jpegBytes: Uint8Array, placement: PdfPagePlacement): Promise<void>
  save(): Promise<Uint8Array>
}

/** Dependencias inyectables de la conversión. */
export interface ImageToPdfDependencies {
  prepareImage(file: File): Promise<PreparedImage>
  createPdfWriter(): Promise<PdfWriter>
}

/** Convertidor que consume el store: recibe archivos y devuelve un PDF. */
export type ImagePdfConverter = (files: readonly File[]) => Promise<Blob>

/** Dimensiones en píxeles. */
export interface ImageSize {
  width: number
  height: number
}

function normalizeMimeType(mimeType: string): string {
  return mimeType.split(';')[0]?.trim().toLowerCase() ?? ''
}

/**
 * Indica si el archivo es una imagen que este hito puede convertir.
 * Solo JPEG y PNG; HEIC/HEIF y otros formatos quedan fuera.
 */
export function isConvertibleImage(
  file: Pick<WorkFile, 'kind' | 'mimeType' | 'extension' | 'isHeic'>,
): boolean {
  if (file.kind !== 'image' || file.isHeic) {
    return false
  }

  const mime = normalizeMimeType(file.mimeType)
  const extension = file.extension.toLowerCase()

  return (
    CONVERTIBLE_IMAGE_MIME_TYPES.includes(
      mime as (typeof CONVERTIBLE_IMAGE_MIME_TYPES)[number],
    ) ||
    CONVERTIBLE_IMAGE_EXTENSIONS.includes(
      extension as (typeof CONVERTIBLE_IMAGE_EXTENSIONS)[number],
    )
  )
}

/**
 * Motivo por el que un archivo de imagen no se puede convertir, o `null` si sí
 * se puede. Permite deshabilitar el interruptor con un mensaje claro.
 */
export function conversionUnavailableReason(
  file: Pick<WorkFile, 'kind' | 'mimeType' | 'extension' | 'isHeic'>,
): string | null {
  if (file.kind !== 'image') {
    return null
  }
  if (file.isHeic) {
    return 'Las fotos HEIC/HEIF no se pueden convertir a PDF en este dispositivo. Usa una copia en JPEG o PNG.'
  }
  if (!isConvertibleImage(file)) {
    return 'Solo las imágenes JPEG y PNG se pueden convertir a PDF.'
  }
  return null
}

/**
 * Calcula el tamaño al que se exportará la imagen.
 *
 * Reduce de forma proporcional solo si el lado largo supera `maxLongEdge`;
 * nunca amplía una imagen pequeña. Redondea a píxeles enteros y garantiza un
 * mínimo de 1 × 1.
 */
export function computeTargetSize(
  width: number,
  height: number,
  maxLongEdge: number,
): ImageSize {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0 ||
    !Number.isFinite(maxLongEdge) ||
    maxLongEdge <= 0
  ) {
    return { width: 0, height: 0 }
  }

  const safeWidth = Math.max(1, Math.round(width))
  const safeHeight = Math.max(1, Math.round(height))
  const longEdge = Math.max(safeWidth, safeHeight)

  if (longEdge <= maxLongEdge) {
    return { width: safeWidth, height: safeHeight }
  }

  const scale = maxLongEdge / longEdge
  return {
    width: Math.max(1, Math.round(safeWidth * scale)),
    height: Math.max(1, Math.round(safeHeight * scale)),
  }
}

/**
 * Coloca la imagen en una hoja A4.
 *
 * - La página es vertical u horizontal según la proporción de la imagen.
 * - La imagen se escala para caber dentro del área útil (A4 menos margen),
 *   conservando su proporción.
 * - Queda centrada en la página.
 */
export function computePagePlacement(
  width: number,
  height: number,
  margin: number = PDF_PAGE_MARGIN_PT,
): PdfPagePlacement {
  const safeWidth = Math.max(1, width)
  const safeHeight = Math.max(1, height)
  const landscape = safeWidth > safeHeight

  const pageWidth = landscape ? A4_HEIGHT_PT : A4_WIDTH_PT
  const pageHeight = landscape ? A4_WIDTH_PT : A4_HEIGHT_PT

  const availableWidth = Math.max(1, pageWidth - margin * 2)
  const availableHeight = Math.max(1, pageHeight - margin * 2)

  const scale = Math.min(
    availableWidth / safeWidth,
    availableHeight / safeHeight,
  )

  const drawWidth = safeWidth * scale
  const drawHeight = safeHeight * scale

  return {
    pageWidth,
    pageHeight,
    x: (pageWidth - drawWidth) / 2,
    y: (pageHeight - drawHeight) / 2,
    width: drawWidth,
    height: drawHeight,
  }
}

function asImageError(error: unknown): ImageConversionError {
  if (error instanceof ImageConversionError) {
    return error
  }
  return new ImageConversionError(
    'decode',
    'No se pudo leer la imagen. Verifica que el archivo no esté dañado.',
  )
}

function asPdfError(error: unknown): ImageConversionError {
  if (error instanceof ImageConversionError) {
    return error
  }
  return new ImageConversionError(
    'pdf',
    'No se pudo crear el PDF. Inténtalo de nuevo; si el problema continúa, reinicia la app.',
  )
}

/**
 * Convierte una o varias imágenes en un PDF de una página por imagen.
 *
 * Acepta un arreglo desde ya (la interfaz del Hito 6 convierte una a la vez)
 * para poder juntar varias imágenes en un PDF más adelante sin reescribir la
 * lógica. Libera cada imagen preparada incluso cuando hay errores.
 */
export async function convertImagesToPdf(
  files: readonly File[],
  deps: ImageToPdfDependencies,
): Promise<Blob> {
  if (files.length === 0) {
    throw new ImageConversionError(
      'empty',
      'No hay imágenes para convertir a PDF.',
    )
  }

  let writer: PdfWriter
  try {
    writer = await deps.createPdfWriter()
  } catch (error) {
    throw new ImageConversionError(
      'pdf',
      error instanceof ImageConversionError
        ? error.message
        : 'No se pudo cargar el generador de PDF. Revisa tu conexión e inténtalo de nuevo.',
    )
  }

  const prepared: PreparedImage[] = []

  try {
    for (const file of files) {
      let image: PreparedImage
      try {
        image = await deps.prepareImage(file)
      } catch (error) {
        throw asImageError(error)
      }

      prepared.push(image)

      const placement = computePagePlacement(image.width, image.height)
      try {
        await writer.addImagePage(image.jpegBytes, placement)
      } catch (error) {
        throw asPdfError(error)
      }
    }

    let bytes: Uint8Array
    try {
      bytes = await writer.save()
    } catch (error) {
      throw asPdfError(error)
    }

    // Copia explícita para entregar un `Uint8Array` con búfer propio al Blob.
    return new Blob([new Uint8Array(bytes)], { type: PDF_MIME_TYPE })
  } finally {
    for (const image of prepared) {
      image.release()
    }
  }
}
