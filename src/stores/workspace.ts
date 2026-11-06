import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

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
import type { AddFilesResult, WorkFile } from '@/types/workspace'

/**
 * Área de trabajo de la sesión: archivos cargados y su asignación a slots.
 *
 * Sin persistencia. Los object URLs se liberan al quitar un archivo o al
 * reiniciar el área (por ejemplo, al cambiar de cliente).
 */
export const useWorkspaceStore = defineStore('workspace', () => {
  const files = ref<WorkFile[]>([])

  /** Secuencia para recordar el orden de asignación durante la sesión. */
  let assignmentSequence = 0

  const hasFiles = computed(() => files.value.length > 0)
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

  /** Reinicia el área de trabajo y libera todos los object URLs. */
  function reset(): void {
    for (const file of files.value) {
      revokeObjectUrl(file.objectUrl)
    }
    files.value = []
  }

  return {
    files,
    hasFiles,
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
    reset,
  }
})
