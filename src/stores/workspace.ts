import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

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

  const hasFiles = computed(() => files.value.length > 0)
  const totalBytes = computed(() => totalFileSize(files.value))
  const overAttachmentLimit = computed(() =>
    isOverAttachmentLimit(totalBytes.value),
  )
  const unassigned = computed(() => unassignedWorkFiles(files.value))
  const assignedCounts = computed(() => assignedCountsBySlot(files.value))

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
    files.value = files.value.map((file) =>
      file.id === id ? { ...file, slotKey } : file,
    )
  }

  /** Quita la asignación sin borrar el archivo. */
  function unassignFile(id: string): void {
    assignFile(id, null)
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
    addFiles,
    removeFile,
    assignFile,
    unassignFile,
    reset,
  }
})
