import {
  JPEG_QUALITY,
  MAX_LONG_EDGE,
  PDF_BACKGROUND_COLOR,
} from '@/config/imageToPdf'
import {
  ImageConversionError,
  computeTargetSize,
  convertImagesToPdf,
  type ImagePdfConverter,
  type ImageToPdfDependencies,
  type PreparedImage,
  type PdfWriter,
} from '@/services/imageToPdf'
import { isHeicFile } from '@/services/workspace'

/**
 * Adaptador de navegador para la conversión imagen → PDF (Hito 6).
 *
 * Aquí sí se usan `createImageBitmap`, `<canvas>` y `pdf-lib` (con import
 * dinámico). Todo lo demás vive en `imageToPdf.ts` y se puede probar en Node.
 */

function isMemoryError(error: unknown): boolean {
  return (
    error instanceof RangeError ||
    (error instanceof DOMException &&
      (error.name === 'QuotaExceededError' ||
        error.name === 'InvalidStateError'))
  )
}

function canvasToJpegBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)
          return
        }
        reject(
          new ImageConversionError(
            'memory',
            'No se pudo generar el JPEG. Puede que el teléfono no tenga memoria suficiente; cierra otras apps e inténtalo de nuevo.',
          ),
        )
      },
      'image/jpeg',
      JPEG_QUALITY,
    )
  })
}

/**
 * Decodifica la imagen respetando su orientación EXIF, la reduce en un canvas
 * (sin ampliar) y la exporta como JPEG con fondo blanco.
 */
export async function prepareImageForPdf(file: File): Promise<PreparedImage> {
  if (
    typeof document === 'undefined' ||
    typeof createImageBitmap !== 'function'
  ) {
    throw new ImageConversionError(
      'unsupported',
      'Este navegador no puede procesar imágenes para convertirlas a PDF.',
    )
  }

  let bitmap: ImageBitmap | null = null
  let canvas: HTMLCanvasElement | null = null

  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })

    const target = computeTargetSize(bitmap.width, bitmap.height, MAX_LONG_EDGE)
    if (target.width < 1 || target.height < 1) {
      throw new ImageConversionError(
        'decode',
        'La imagen no tiene dimensiones válidas para convertirla a PDF.',
      )
    }

    canvas = document.createElement('canvas')
    canvas.width = target.width
    canvas.height = target.height

    const context = canvas.getContext('2d')
    if (!context) {
      throw new ImageConversionError(
        'unsupported',
        'Este navegador no puede dibujar la imagen para convertirla a PDF.',
      )
    }

    // Fondo blanco: un PNG con transparencia no debe salir con zonas negras.
    context.fillStyle = PDF_BACKGROUND_COLOR
    context.fillRect(0, 0, target.width, target.height)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, 0, 0, target.width, target.height)

    const blob = await canvasToJpegBlob(canvas)
    const jpegBytes = new Uint8Array(await blob.arrayBuffer())

    const preparedBitmap = bitmap
    const preparedCanvas = canvas
    bitmap = null
    canvas = null

    return {
      width: target.width,
      height: target.height,
      jpegBytes,
      release() {
        preparedBitmap.close()
        preparedCanvas.width = 0
        preparedCanvas.height = 0
      },
    }
  } catch (error) {
    bitmap?.close()
    if (canvas) {
      canvas.width = 0
      canvas.height = 0
    }

    if (error instanceof ImageConversionError) {
      throw error
    }

    if (isHeicFile(file.type, file.name)) {
      throw new ImageConversionError(
        'heic',
        'Este dispositivo no puede decodificar imágenes HEIC/HEIF. Convierte la foto a JPEG o PNG en otro dispositivo y vuelve a intentarlo.',
      )
    }

    if (isMemoryError(error)) {
      throw new ImageConversionError(
        'memory',
        'No se pudo procesar la imagen por falta de memoria. Cierra otras apps e inténtalo de nuevo.',
      )
    }

    throw new ImageConversionError(
      'decode',
      'No se pudo decodificar la imagen. Verifica que el archivo no esté dañado y que sea JPEG o PNG.',
    )
  }
}

/** Crea un escritor de PDF con `pdf-lib` cargado en ese momento (chunk aparte). */
async function createBrowserPdfWriter(): Promise<PdfWriter> {
  let pdfLib: typeof import('pdf-lib')
  try {
    pdfLib = await import('pdf-lib')
  } catch {
    throw new ImageConversionError(
      'pdf',
      'No se pudo cargar el generador de PDF. Revisa tu conexión e inténtalo de nuevo.',
    )
  }

  const document = await pdfLib.PDFDocument.create()

  return {
    async addImagePage(jpegBytes, placement) {
      const image = await document.embedJpg(jpegBytes)
      const page = document.addPage([placement.pageWidth, placement.pageHeight])
      page.drawImage(image, {
        x: placement.x,
        y: placement.y,
        width: placement.width,
        height: placement.height,
      })
    },
    async save() {
      return document.save()
    },
  }
}

/** Dependencias reales del navegador. */
export const browserImageToPdfDependencies: ImageToPdfDependencies = {
  prepareImage: prepareImageForPdf,
  createPdfWriter: createBrowserPdfWriter,
}

/** Convertidor que usa la app (el store puede sustituirlo en pruebas). */
export const convertFilesToPdf: ImagePdfConverter = (files) =>
  convertImagesToPdf(files, browserImageToPdfDependencies)
