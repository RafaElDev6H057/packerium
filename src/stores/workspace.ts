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

  /** Secuencia para recordar el orden de asignación durante la sesión. */
  let assignmentSequence = 0

  /** Secuencia para recordar el orden de emparejamiento (Hito 9). */
  let pairingSequence = 0

  const hasFiles = computed(() => files.value.length > 0)
  const isConversionBusy = computed(() => convertingFileId.value !== null)
  const totalBytes = computed(() => totalFileSize(files.value))
  const includedFiles = computed(() =>
    files.value.filter((file) => file.includedInZip),
  )
  const includedBytes = computed(() => totalFileSize(includedFiles.value))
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
    files.value = files.value
      .filter((candidate) => candidate.id !== id)
      .map((candidate) =>
        candidate.pairedWithFileId === id
          ? {
              ...candidate,
              pairedWithFileId: null,
              pairingOrder: null,
              nameOrigin:
                candidate.nameOrigin === 'auto'
                  ? ('original' as const)
                  : candidate.nameOrigin,
            }
          : candidate,
      )
    clearConversionError(id)
  }

  /** Nombre que deja de seguir al archivo emparejado al romperse la pareja. */
  function detachedNameOrigin(file: WorkFile): WorkFile['nameOrigin'] {
    return file.nameOrigin === 'auto' ? 'original' : file.nameOrigin
  }

  /**
   * Asigna un archivo a un documento. `null` lo deja «sin asignar».
   *
   * `origin` distingue la asignación manual (la del usuario) de la automática
   * del Hito 13. Si el usuario desasigna o reasigna un archivo que había sido
   * auto-asignado, se marca `autoAssignOptOut` para no volver a tocarlo.
   *
   * Si el archivo cambia de documento, se rompen los emparejamientos que lo
   * involucran: el propio y los de las remisiones que apuntaban a esta OC. En
   * los nombres automáticos se vuelve a la base original; el nombre manual se
   * conserva intacto.
   */
  function assignFile(
    id: string,
    slotKey: string | null,
    origin: 'manual' | 'auto' = 'manual',
  ): void {
    const target = files.value.find((candidate) => candidate.id === id)
    if (!target) {
      return
    }

    const slotChanged = target.slotKey !== slotKey
    if (slotChanged && slotKey !== null) {
      assignmentSequence += 1
    }

    files.value = files.value.map((file) => {
      if (file.id === id) {
        if (!slotChanged) {
          return file
        }
        return {
          ...file,
          slotKey,
          assignmentOrder: slotKey === null ? null : assignmentSequence,
          pairedWithFileId: null,
          pairingOrder: null,
          nameOrigin: detachedNameOrigin(file),
          autoAssigned: origin === 'auto',
          autoAssignOptOut:
            origin === 'manual' && file.autoAssigned
              ? true
              : file.autoAssignOptOut,
        }
      }

      if (slotChanged && file.pairedWithFileId === id) {
        return {
          ...file,
          pairedWithFileId: null,
          pairingOrder: null,
          nameOrigin: detachedNameOrigin(file),
        }
      }

      return file
    })
  }

  /** Quita la asignación sin borrar el archivo. */
  function unassignFile(id: string): void {
    assignFile(id, null)
  }

  /**
   * Empareja un archivo origen (por ejemplo, una remisión) con uno destino
   * (por ejemplo, una OC). `targetId: null` desempareja.
   *
   * `targetSlotKey` es la `key` del documento con el que se permite emparejar
   * (`pairsWith`); se valida que el destino esté asignado a ese documento.
   */
  function setPairing(
    sourceId: string,
    targetId: string | null,
    targetSlotKey: string,
  ): { ok: boolean; error: string | null } {
    if (targetId === null) {
      unpairFile(sourceId)
      return { ok: true, error: null }
    }

    const source = files.value.find((file) => file.id === sourceId)
    if (!source) {
      return { ok: false, error: 'El archivo ya no está en el área de trabajo.' }
    }
    if (source.slotKey === null) {
      return {
        ok: false,
        error: 'Asigna primero este archivo al documento que corresponda.',
      }
    }

    const target = files.value.find((file) => file.id === targetId)
    if (!target || target.id === sourceId) {
      return {
        ok: false,
        error: 'El archivo con el que quieres emparejar no está disponible.',
      }
    }
    if (target.slotKey !== targetSlotKey) {
      return {
        ok: false,
        error: 'Solo puedes emparejar con archivos asignados al documento destino.',
      }
    }

    pairingSequence += 1
    files.value = files.value.map((file) =>
      file.id === sourceId
        ? {
            ...file,
            pairedWithFileId: targetId,
            pairingOrder: pairingSequence,
            nameOrigin: 'auto',
          }
        : file,
    )
    return { ok: true, error: null }
  }

  /**
   * Desempareja un archivo. Si el nombre era automático, vuelve a la base
   * original; la base guardada nunca se modificó mientras fue automático.
   */
  function unpairFile(id: string): void {
    files.value = files.value.map((file) =>
      file.id === id
        ? {
            ...file,
            pairedWithFileId: null,
            pairingOrder: null,
            nameOrigin: detachedNameOrigin(file),
          }
        : file,
    )
  }

  /**
   * Vuelve a hacer que el nombre siga al archivo emparejado. Devuelve `false`
   * si el archivo ya no tiene una pareja válida.
   */
  function useAutomaticName(id: string): boolean {
    const file = files.value.find((candidate) => candidate.id === id)
    if (!file || file.pairedWithFileId === null) {
      return false
    }

    const target = files.value.find(
      (candidate) => candidate.id === file.pairedWithFileId,
    )
    if (!target || target.slotKey === null) {
      return false
    }

    files.value = files.value.map((candidate) =>
      candidate.id === id ? { ...candidate, nameOrigin: 'auto' } : candidate,
    )
    return true
  }

  /**
   * Incluye o excluye el archivo del ZIP (Hito 8). Por defecto todos entran,
   * estén asignados o no. Solo vive en memoria.
   */
  function setFileIncluded(id: string, included: boolean): void {
    files.value = files.value.map((file) =>
      file.id === id ? { ...file, includedInZip: included } : file,
    )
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
   *
   * `context` permite usar el nombre final visible (por ejemplo, el automático
   * de una remisión emparejada) y los nombres finales de los demás archivos.
   */
  function addSuffixToName(
    id: string,
    context: {
      baseName?: string
      takenFinalNames?: readonly string[]
    } = {},
  ): void {
    const file = files.value.find((candidate) => candidate.id === id)
    if (!file) {
      return
    }

    const taken =
      context.takenFinalNames ??
      files.value
        .filter((candidate) => candidate.id !== id)
        .map((candidate) => finalNameOf(candidate))
    const baseName = nextAvailableBaseName(
      context.baseName ?? file.baseName,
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
   * Siempre está disponible: el Hito 8 invalida el ZIP generado si la
   * conversión cambia, en lugar de bloquear «Deshacer conversión».
   */
  function undoConversion(id: string): boolean {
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

  /** Reinicia el área de trabajo y libera todos los object URLs. */
  function reset(): void {
    for (const file of files.value) {
      revokeObjectUrl(file.objectUrl)
    }
    files.value = []
    conversionErrors.value = {}
    convertingFileId.value = null
    assignmentSequence = 0
    pairingSequence = 0
  }

  return {
    files,
    hasFiles,
    isConversionBusy,
    convertingFileId,
    conversionErrors,
    totalBytes,
    includedFiles,
    includedBytes,
    overAttachmentLimit,
    unassigned,
    assignedCounts,
    nameCollisions,
    collidingFileIds,
    addFiles,
    removeFile,
    assignFile,
    unassignFile,
    setPairing,
    unpairFile,
    useAutomaticName,
    setFileIncluded,
    renameFile,
    restoreOriginalName,
    addSuffixToName,
    convertImageToPdf,
    undoConversion,
    reset,
  }
})
