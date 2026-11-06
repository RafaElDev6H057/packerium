import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { PDF_EXTENSION, PDF_MIME_TYPE } from '@/config/imageToPdf'
import {
  ImageConversionError,
  conversionUnavailableReason,
  type ImagePdfConverter,
} from '@/services/imageToPdf'
import { convertFilesToPdf } from '@/services/imageToPdfBrowser'
import {
  finalNameOf,
  findNameCollisions,
  nextAvailableBaseName,
  splitFileName,
  validateBaseName,
  type BaseNameValidation,
} from '@/services/naming'
import {
  assignedCountsBySlot,
  createFileId,
  createObjectUrl,
  createWorkFile,
  findDuplicateFile,
  isOverAttachmentLimit,
  revokeObjectUrl,
  totalFileSize,
  unassignedWorkFiles,
} from '@/services/workspace'
import type {
  AddFilesResult,
  ImageConversionResult,
  WorkFile,
  WorkFileOriginalSnapshot,
} from '@/types/workspace'

/**
 * Área de trabajo de la sesión: archivos cargados y su asignación a slots.
 *
 * Sin persistencia. Los object URLs se liberan al quitar un archivo o al
 * reiniciar el área (por ejemplo, al cambiar de cliente).
 */
export const useWorkspaceStore = defineStore('workspace', () => {
  const files = ref<WorkFile[]>([])

  /** Id del archivo que se está convirtiendo; `null` si no hay conversión. */
  const convertingFileId = ref<string | null>(null)

  /** Último error de conversión por archivo, para mostrarlo en su tarjeta. */
  const conversionErrors = ref<Record<string, string>>({})

  /**
   * Bandera reservada para el Hito 8. Mientras el ZIP no se haya generado,
   * «Deshacer conversión» está permitido.
   *
   * TODO(Hito 8): llamar a `markZipGenerated()` al generar el ZIP para que
   * `undoConversion` deje de restaurar originales.
   */
  const zipGenerated = ref(false)

  /** Secuencia para recordar el orden de asignación durante la sesión. */
  let assignmentSequence = 0

  const hasFiles = computed(() => files.value.length > 0)
  const isConversionBusy = computed(() => convertingFileId.value !== null)
  const totalBytes = computed(() => totalFileSize(files.value))
  const overAttachmentLimit = computed(() =>
    isOverAttachmentLimit(totalBytes.value),
  )
  const unassigned = computed(() => unassignedWorkFiles(files.value))
  const assignedCounts = computed(() => assignedCountsBySlot(files.value))
  const nameCollisions = computed(() => findNameCollisions(files.value))
  const collidingFileIds = computed(
    () => new Set(nameCollisions.value.flatMap((group) => group.fileIds)),
  )

  /**
   * Agrega archivos al área de trabajo.
   *
   * Los duplicados exactos (mismo nombre, tamaño y fecha de modificación) se
   * omiten y se devuelven en `duplicates` para avisar sin duplicar en silencio.
   */
  function addFiles(incoming: Iterable<File>): AddFilesResult {
    const added: WorkFile[] = []
    const duplicates: string[] = []
    const next = [...files.value]

    for (const file of incoming) {
      if (findDuplicateFile(next, file) !== null) {
        duplicates.push(file.name)
        continue
      }

      const workFile = createWorkFile(
        file,
        createFileId(),
        createObjectUrl(file),
      )
      next.push(workFile)
      added.push(workFile)
    }

    files.value = next
    return { added, duplicates }
  }

  /** Quita un archivo y libera su object URL. */
  function removeFile(id: string): void {
    const file = files.value.find((candidate) => candidate.id === id)
    if (!file) {
      return
    }
    revokeObjectUrl(file.objectUrl)
    files.value = files.value.filter((candidate) => candidate.id !== id)
    clearConversionError(id)
  }

  /** Asigna un archivo a un documento. `null` lo deja «sin asignar». */
  function assignFile(id: string, slotKey: string | null): void {
    files.value = files.value.map((file) => {
      if (file.id !== id) {
        return file
      }
      if (slotKey === null) {
        return { ...file, slotKey: null, assignmentOrder: null }
      }
      assignmentSequence += 1
      return { ...file, slotKey, assignmentOrder: assignmentSequence }
    })
  }

  /** Quita la asignación sin borrar el archivo. */
  function unassignFile(id: string): void {
    assignFile(id, null)
  }

  /**
   * Cambia la base del nombre final. La extensión no se toca.
   *
   * Devuelve el resultado de la validación; si no es válido, el archivo queda
   * igual y la interfaz puede mostrar el mensaje.
   */
  function renameFile(id: string, baseName: string): BaseNameValidation {
    const validation = validateBaseName(baseName)
    if (!validation.ok) {
      return validation
    }

    files.value = files.value.map((file) =>
      file.id === id
        ? {
            ...file,
            baseName: validation.base,
            nameOrigin: 'manual',
          }
        : file,
    )
    return validation
  }

  /**
   * Restaura la base del nombre original. La extensión actual se conserva
   * (importante cuando el Hito 6 convierta una imagen a PDF).
   */
  function restoreOriginalName(id: string): void {
    const target = files.value.find((file) => file.id === id)
    if (!target) {
      return
    }

    const { base } = splitFileName(target.originalName)

    files.value = files.value.map((file) =>
      file.id === id
        ? {
            ...file,
            baseName: base,
            nameOrigin: 'original',
          }
        : file,
    )
  }

  /**
   * Aplica el siguiente sufijo libre `(2)`, `(3)`… al archivo indicado.
   * Solo cambia la base; el usuario decide cuándo usarlo.
   */
  function addSuffixToName(id: string): void {
    const file = files.value.find((candidate) => candidate.id === id)
    if (!file) {
      return
    }

    const taken = files.value
      .filter((candidate) => candidate.id !== id)
      .map((candidate) => finalNameOf(candidate))
    const baseName = nextAvailableBaseName(
      file.baseName,
      file.nameExtension,
      taken,
    )

    files.value = files.value.map((candidate) =>
      candidate.id === id
        ? {
            ...candidate,
            baseName,
            nameOrigin: 'manual',
          }
        : candidate,
    )
  }

  function setConversionError(id: string, message: string): void {
    conversionErrors.value = { ...conversionErrors.value, [id]: message }
  }

  function clearConversionError(id: string): void {
    if (!(id in conversionErrors.value)) {
      return
    }
    const next = { ...conversionErrors.value }
    delete next[id]
    conversionErrors.value = next
  }

  function snapshotOf(file: WorkFile): WorkFileOriginalSnapshot {
    return {
      file: file.file,
      extension: file.extension,
      mimeType: file.mimeType,
      size: file.size,
      kind: file.kind,
      nameExtension: file.nameExtension,
      isHeic: file.isHeic,
    }
  }

  function conversionErrorMessage(error: unknown): string {
    if (error instanceof ImageConversionError) {
      return error.message
    }
    return 'No se pudo convertir la imagen a PDF. El archivo original no se modificó.'
  }

  /**
   * Convierte una imagen a PDF y reemplaza el archivo en el área de trabajo.
   *
   * El `File` original, la extensión, el MIME, el tamaño y el tipo se guardan
   * en `convertedFrom` para poder deshacer. El PDF es lo único que cuenta para
   * el tamaño total y para el futuro ZIP.
   *
   * Solo se permite una conversión a la vez para cuidar la memoria del
   * teléfono. En pruebas se puede inyectar otro `converter`.
   */
  async function convertImageToPdf(
    id: string,
    converter: ImagePdfConverter = convertFilesToPdf,
  ): Promise<ImageConversionResult> {
    const target = files.value.find((candidate) => candidate.id === id)
    if (!target) {
      return {
        ok: false,
        fileId: id,
        error: 'El archivo ya no está en el área de trabajo.',
      }
    }

    if (target.kind !== 'image') {
      const message = 'Solo las imágenes se pueden convertir a PDF.'
      setConversionError(id, message)
      return { ok: false, fileId: id, error: message }
    }

    if (isConversionBusy.value) {
      return {
        ok: false,
        fileId: id,
        error: 'Ya hay una conversión en curso. Espera a que termine.',
      }
    }

    const unavailableReason = conversionUnavailableReason(target)
    if (unavailableReason !== null) {
      setConversionError(id, unavailableReason)
      return { ok: false, fileId: id, error: unavailableReason }
    }

    const sizeBefore = target.size
    const original = snapshotOf(target)
    const originalUrl = target.objectUrl

    convertingFileId.value = id
    clearConversionError(id)

    try {
      const pdfBlob = await converter([target.file])

      if (!(pdfBlob instanceof Blob) || pdfBlob.size === 0) {
        throw new ImageConversionError(
          'pdf',
          'El PDF generado está vacío. El archivo original no se modificó.',
        )
      }

      const current = files.value.find((candidate) => candidate.id === id)
      if (!current || current.convertedFrom !== null) {
        throw new ImageConversionError(
          'pdf',
          'El archivo cambió mientras se convertía. Inténtalo de nuevo.',
        )
      }

      const pdfFile = new File(
        [pdfBlob],
        `${current.baseName}${PDF_EXTENSION}`,
        { type: PDF_MIME_TYPE, lastModified: Date.now() },
      )
      const pdfObjectUrl = createObjectUrl(pdfFile)

      files.value = files.value.map((candidate) =>
        candidate.id === id
          ? {
              ...candidate,
              file: pdfFile,
              mimeType: PDF_MIME_TYPE,
              size: pdfFile.size,
              extension: 'pdf',
              kind: 'pdf' as const,
              nameExtension: PDF_EXTENSION,
              objectUrl: pdfObjectUrl,
              isHeic: false,
              convertedFrom: original,
            }
          : candidate,
      )

      revokeObjectUrl(originalUrl)

      return {
        ok: true,
        fileId: id,
        sizeBefore,
        sizeAfter: pdfFile.size,
        pdfIsLarger: pdfFile.size > sizeBefore,
      }
    } catch (error) {
      const message = conversionErrorMessage(error)
      if (files.value.some((candidate) => candidate.id === id)) {
        setConversionError(id, message)
      }
      return { ok: false, fileId: id, error: message }
    } finally {
      if (convertingFileId.value === id) {
        convertingFileId.value = null
      }
    }
  }

  /**
   * Deshace una conversión y restaura el archivo original.
   *
   * Devuelve `false` si no hay nada que deshacer o si el ZIP ya se generó
   * (extensión prevista para el Hito 8).
   */
  function undoConversion(id: string): boolean {
    if (zipGenerated.value) {
      return false
    }

    const target = files.value.find((candidate) => candidate.id === id)
    const original = target?.convertedFrom
    if (!target || !original) {
      return false
    }

    const restoredUrl = createObjectUrl(original.file)

    files.value = files.value.map((candidate) =>
      candidate.id === id
        ? {
            ...candidate,
            file: original.file,
            mimeType: original.mimeType,
            size: original.size,
            extension: original.extension,
            kind: original.kind,
            nameExtension: original.nameExtension,
            objectUrl: restoredUrl,
            isHeic: original.isHeic,
            convertedFrom: null,
          }
        : candidate,
    )

    revokeObjectUrl(target.objectUrl)
    clearConversionError(id)
    return true
  }

  /**
   * Punto de extensión del Hito 8: al generar el ZIP, «Deshacer conversión»
   * deja de estar disponible.
   */
  function markZipGenerated(): void {
    zipGenerated.value = true
  }

  /** Reinicia el área de trabajo y libera todos los object URLs. */
  function reset(): void {
    for (const file of files.value) {
      revokeObjectUrl(file.objectUrl)
    }
    files.value = []
    conversionErrors.value = {}
    zipGenerated.value = false
  }

  return {
    files,
    hasFiles,
    isConversionBusy,
    convertingFileId,
    conversionErrors,
    zipGenerated,
    totalBytes,
    overAttachmentLimit,
    unassigned,
    assignedCounts,
    nameCollisions,
    collidingFileIds,
    addFiles,
    removeFile,
    assignFile,
    unassignFile,
    renameFile,
    restoreOriginalName,
    addSuffixToName,
    convertImageToPdf,
    undoConversion,
    markZipGenerated,
    reset,
  }
})
