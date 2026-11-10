import { defineStore } from 'pinia'
import { watch } from 'vue'

import {
  AUTO_ASSIGN_NOTICES,
  isXmlWorkFile,
  planInvoiceAutoAssign,
  planXmlAutoAssign,
} from '@/services/autoAssign'
import { useCfdiStore } from '@/stores/cfdi'
import { useNoticesStore } from '@/stores/notices'
import { useSessionStore } from '@/stores/session'
import { useWorkspaceStore } from '@/stores/workspace'
import type { WorkFile } from '@/types/workspace'

/**
 * Orquesta la auto-asignación del Hito 13.
 *
 * Une `session`, `workspace`, `cfdi` y los avisos. La lógica de decisión es
 * pura (`services/autoAssign.ts`) y las mutaciones usan las acciones
 * existentes de `workspace`, así que no hay una segunda ruta de asignación.
 */
export const useAutoAssignStore = defineStore('autoAssign', () => {
  const session = useSessionStore()
  const workspace = useWorkspaceStore()
  const cfdi = useCfdiStore()
  const notices = useNoticesStore()

  /** Un lote con XML asignado espera a que el CFDI termine de leerse. */
  let pendingXmlInvoice = false
  /** El lote ya mostró un aviso más importante (por ejemplo, segundo XML). */
  let suppressInvoiceNotice = false

  function resetPending(): void {
    pendingXmlInvoice = false
    suppressInvoiceNotice = false
  }

  /** Aplica el plan de factura y muestra el aviso que corresponda. */
  function applyInvoice(uuid: string, xmlAssigned: boolean): void {
    const client = session.currentClient
    if (!client) {
      return
    }

    const plan = planInvoiceAutoAssign(workspace.files, client, uuid)
    if (plan.assignment) {
      workspace.assignFile(
        plan.assignment.fileId,
        plan.assignment.slotKey,
        'auto',
      )
    }

    const suppressed = suppressInvoiceNotice
    suppressInvoiceNotice = false
    if (suppressed) {
      return
    }

    const warning = plan.warnings[0]
    if (warning) {
      notices.notify(warning)
      return
    }

    if (plan.assignment) {
      notices.notify(
        xmlAssigned
          ? AUTO_ASSIGN_NOTICES.xmlAndInvoice
          : AUTO_ASSIGN_NOTICES.invoice,
      )
      return
    }

    if (plan.notFound && xmlAssigned) {
      notices.notify(AUTO_ASSIGN_NOTICES.xmlOnly)
    }
  }

  /**
   * Se llama después de `workspace.addFiles`. Solo recibe los archivos nuevos
   * para no repetir avisos de lotes anteriores.
   */
  function handleAddedFiles(added: readonly WorkFile[]): void {
    const client = session.currentClient
    if (!client) {
      return
    }

    const addedIds = new Set(added.map((file) => file.id))
    const addedXml = added.some(isXmlWorkFile)
    const hasCfdiDestination = client.documents.some(
      (document) => document.isCfdiSource,
    )

    const xmlPlan = planXmlAutoAssign(workspace.files, client)
    let xmlAssignedNow = false
    if (xmlPlan.assignment) {
      workspace.assignFile(
        xmlPlan.assignment.fileId,
        xmlPlan.assignment.slotKey,
        'auto',
      )
      xmlAssignedNow = true
    }

    const extraAddedXml =
      hasCfdiDestination &&
      addedXml &&
      xmlPlan.extraFileIds.some((id) => addedIds.has(id))

    if (extraAddedXml) {
      notices.notify(AUTO_ASSIGN_NOTICES.secondXml)
      suppressInvoiceNotice = true
    }

    const uuid = cfdi.data?.uuid ?? null
    if (uuid) {
      const xmlAssigned = pendingXmlInvoice || xmlAssignedNow
      pendingXmlInvoice = false
      applyInvoice(uuid, xmlAssigned)
      return
    }

    pendingXmlInvoice = pendingXmlInvoice || xmlAssignedNow
    if (!pendingXmlInvoice) {
      suppressInvoiceNotice = false
    }
  }

  // La factura se evalúa cuando el CFDI ya está disponible, sin importar si el
  // XML llegó antes, después o en el mismo lote que el PDF.
  watch(
    () => cfdi.data?.uuid ?? null,
    (uuid) => {
      if (!uuid) {
        resetPending()
        return
      }

      const xmlAssigned = pendingXmlInvoice
      pendingXmlInvoice = false
      applyInvoice(uuid, xmlAssigned)
    },
  )

  watch(() => session.currentClientId, resetPending, { flush: 'sync' })
  watch(
    () => workspace.files.length,
    (length) => {
      if (length === 0) {
        resetPending()
      }
    },
    { flush: 'sync' },
  )

  return {
    handleAddedFiles,
  }
})
