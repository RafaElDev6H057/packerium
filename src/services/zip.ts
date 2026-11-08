import type { WorkFileKind } from '@/types/workspace'

/**
 * Generación del ZIP (Hito 8).
 *
 * `fflate` se carga con `import()` dinámico para no engordar el bundle inicial.
 * Se usa la API de streaming (`Zip` + `ZipPassThrough`/`ZipDeflate`) para leer
 * y empujar un archivo a la vez: así no se mantienen todos los `ArrayBuffer`
 * de origen en memoria. Los PDF/JPEG/PNG y demás formatos ya comprimidos se
 * guardan con nivel 0; XML y texto se comprimen.
 */

export type ZipErrorCode = 'empty' | 'read' | 'memory' | 'zip'

/** Error controlado del ZIP, siempre con mensaje en español. */
export class ZipBuildError extends Error {
  readonly code: ZipErrorCode

  constructor(code: ZipErrorCode, message: string) {
    super(message)
    this.name = 'ZipBuildError'
    this.code = code
  }
}

export interface ZipEntryInput {
  /** Nombre definitivo dentro del ZIP. */
  name: string
  file: File
  kind: WorkFileKind
  mimeType: string
  /** Fecha de modificación para la entrada; `0` usa la fecha actual. */
  lastModified: number
}

export interface ZipProgress {
  /** Archivos terminados. */
  done: number
  total: number
  /** Nombre del archivo que se está procesando. */
  currentName: string
}

export interface BuildZipOptions {
  zipName: string
  entries: readonly ZipEntryInput[]
  onProgress?: (progress: ZipProgress) => void
}

const TEXT_EXTENSIONS = new Set([
  'xml',
  'txt',
  'csv',
  'json',
  'html',
  'htm',
  'css',
  'js',
  'mjs',
  'md',
  'svg',
])

function extensionOf(name: string): string {
  const dot = name.lastIndexOf('.')
  if (dot <= 0 || dot === name.length - 1) {
    return ''
  }
  return name.slice(dot + 1).toLowerCase()
}

/**
 * Nivel de compresión para una entrada.
 *
 * - XML y texto: 6 (compresión normal).
 * - PDF, imágenes y cualquier otro formato ya comprimido: 0 (store).
 */
export function compressionLevelFor(
  entry: Pick<ZipEntryInput, 'kind' | 'mimeType' | 'name'>,
): 0 | 6 {
  if (entry.kind === 'xml') {
    return 6
  }
  if (entry.mimeType.toLowerCase().startsWith('text/')) {
    return 6
  }
  if (TEXT_EXTENSIONS.has(extensionOf(entry.name))) {
    return 6
  }
  return 0
}

function isMemoryError(error: unknown): boolean {
  if (error instanceof RangeError) {
    return true
  }
  if (!(error instanceof Error)) {
    return false
  }
  const message = error.message.toLowerCase()
  return message.includes('memory') || message.includes('allocation')
}

function asZipError(error: unknown): ZipBuildError {
  if (error instanceof ZipBuildError) {
    return error
  }
  if (isMemoryError(error)) {
    return new ZipBuildError(
      'memory',
      'No hay memoria suficiente para generar el ZIP. Quita algunos archivos o reinicia la app e inténtalo de nuevo.',
    )
  }
  return new ZipBuildError(
    'zip',
    'No se pudo generar el ZIP. Inténtalo de nuevo; si el problema continúa, reinicia la app.',
  )
}

function yieldToEventLoop(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0)
  })
}

/**
 * Genera el ZIP y devuelve un `File` con el nombre solicitado.
 *
 * Procesa los archivos de uno en uno y cede el hilo entre cada uno para que la
 * interfaz pueda repintar el progreso. Si un archivo no se puede leer, el error
 * indica cuál falló.
 */
export async function buildZip(options: BuildZipOptions): Promise<File> {
  if (options.entries.length === 0) {
    throw new ZipBuildError(
      'empty',
      'No hay archivos incluidos en el ZIP.',
    )
  }

  const { Zip, ZipDeflate, ZipPassThrough } = await import('fflate')

  const chunks: Uint8Array<ArrayBuffer>[] = []
  let resolveDone: () => void = () => {}
  let rejectDone: (reason: unknown) => void = () => {}
  let callbackError: ZipBuildError | null = null

  const done = new Promise<void>((resolve, reject) => {
    resolveDone = resolve
    rejectDone = reject
  })

  const zip = new Zip((error, chunk, final) => {
    if (error) {
      callbackError = asZipError(error)
      rejectDone(callbackError)
      return
    }
    if (chunk.length > 0) {
      chunks.push(chunk)
    }
    if (final) {
      resolveDone()
    }
  })

  try {
    const total = options.entries.length

    for (let index = 0; index < total; index += 1) {
      const entry = options.entries[index]
      if (!entry) {
        continue
      }

      options.onProgress?.({
        done: index,
        total,
        currentName: entry.name,
      })

      let buffer: ArrayBuffer
      try {
        buffer = await entry.file.arrayBuffer()
      } catch {
        throw new ZipBuildError(
          'read',
          `No se pudo leer el archivo «${entry.name}». Vuelve a agregarlo e inténtalo de nuevo.`,
        )
      }

      const data = new Uint8Array(buffer)
      const level = compressionLevelFor(entry)
      const stream =
        level === 0
          ? new ZipPassThrough(entry.name)
          : new ZipDeflate(entry.name, { level })
      stream.mtime =
        entry.lastModified > 0 ? new Date(entry.lastModified) : new Date()

      zip.add(stream)
      stream.push(data, true)

      if (callbackError) {
        throw callbackError
      }

      options.onProgress?.({
        done: index + 1,
        total,
        currentName: entry.name,
      })

      // Cede el hilo para que el navegador pinte el progreso y pueda recolectar
      // el búfer del archivo anterior.
      await yieldToEventLoop()
    }

    zip.end()
    await done

    const blob = new Blob(chunks, { type: 'application/zip' })
    return new File([blob], options.zipName, {
      type: 'application/zip',
      lastModified: Date.now(),
    })
  } catch (error) {
    zip.terminate()
    throw asZipError(error)
  }
}
