import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

import {
  buildMailto,
  joinRecipients,
  parseRecipients,
  type MailtoResult,
} from '@/services/emails'
import {
  buildTemplateValues,
  renderTemplate,
  unresolvedTemplateVariables,
} from '@/services/templates'
import { useCfdiStore } from '@/stores/cfdi'
import { useSessionStore } from '@/stores/session'
import type { TemplateVariable } from '@/types/client'

/** Campos de destinatarios editables. */
export type RecipientField = 'to' | 'cc'

export interface AddRecipientsResult {
  /** Correos que se agregaron a la lista. */
  added: string[]
  /** Correos válidos que ya estaban y se omitieron. */
  duplicates: string[]
  /** Textos rechazados; la interfaz los deja en el campo para corregirlos. */
  invalid: string[]
}

/**
 * Correo editable de la sesión (Hito 7).
 *
 * Sin persistencia. Para, CC y Asunto se precargan del perfil elegido y se
 * reinician al cambiar de cliente. El asunto automático se renderiza con la
 * plantilla y los datos del XML; en cuanto el usuario lo edita a mano, deja de
 * sobrescribirse aunque el XML, los nombres o las asignaciones cambien.
 */
export const useEmailStore = defineStore('email', () => {
  const session = useSessionStore()
  const cfdi = useCfdiStore()

  const to = ref<string[]>([])
  const cc = ref<string[]>([])

  /**
   * Asunto escrito por el usuario. Solo se usa mientras `subjectEdited` sea
   * `true`; el asunto automático no se guarda porque se deriva del perfil y
   * del XML.
   */
  const manualSubject = ref('')
  const subjectEdited = ref(false)
  const toEdited = ref(false)
  const ccEdited = ref(false)

  const profileTo = computed(() => session.currentClient?.to ?? [])
  const profileCc = computed(() => session.currentClient?.cc ?? [])

  const values = computed(() =>
    buildTemplateValues(session.currentClient?.name ?? '', cfdi.data),
  )

  /**
   * Asunto derivado de la plantilla. Sin XML se muestra la plantilla literal,
   * igual que en el Hito 5; con XML se sustituyen las variables disponibles.
   */
  const automaticSubject = computed(() => {
    const client = session.currentClient
    if (!client) {
      return ''
    }
    if (!cfdi.data) {
      return client.subjectTemplate
    }
    return renderTemplate(client.subjectTemplate, values.value)
  })

  /** Asunto vigente: el manual si existe, o el automático. */
  const subject = computed({
    get: () => (subjectEdited.value ? manualSubject.value : automaticSubject.value),
    set: (value: string) => {
      manualSubject.value = value
      subjectEdited.value = true
    },
  })

  const subjectUnresolved = computed<TemplateVariable[]>(() =>
    unresolvedTemplateVariables(subject.value),
  )

  const toText = computed(() => joinRecipients(to.value))
  const ccText = computed(() => joinRecipients(cc.value))

  const mailto = computed<MailtoResult>(() =>
    buildMailto({ to: to.value, cc: cc.value, subject: subject.value }),
  )

  function resetFromClient(): void {
    const client = session.currentClient
    to.value = client ? [...client.to] : []
    cc.value = client ? [...client.cc] : []
    manualSubject.value = ''
    subjectEdited.value = false
    toEdited.value = false
    ccEdited.value = false
  }

  // `flush: 'sync'` reinicia el correo en el mismo momento en que cambia el
  // cliente, junto con el checklist y el área de trabajo.
  watch(() => session.currentClientId, resetFromClient, {
    immediate: true,
    flush: 'sync',
  })

  function recipientsOf(field: RecipientField): string[] {
    return field === 'to' ? to.value : cc.value
  }

  function setRecipients(field: RecipientField, emails: string[]): void {
    if (field === 'to') {
      to.value = emails
      return
    }
    cc.value = emails
  }

  function markEdited(field: RecipientField): void {
    if (field === 'to') {
      toEdited.value = true
      return
    }
    ccEdited.value = true
  }

  /**
   * Agrega los correos válidos de un texto y reporta los rechazados.
   *
   * No agrega nada en silencio: los inválidos y los repetidos se devuelven
   * para que la interfaz los muestre. La comparación no distingue mayúsculas.
   */
  function addRecipients(
    field: RecipientField,
    text: string,
  ): AddRecipientsResult {
    const parsed = parseRecipients(text)
    const current = recipientsOf(field)
    const existing = new Set(current.map((email) => email.toLowerCase()))

    const added: string[] = []
    const duplicateKeys = new Set<string>()
    const duplicates: string[] = []

    for (const duplicate of parsed.duplicates) {
      const key = duplicate.toLowerCase()
      if (!duplicateKeys.has(key)) {
        duplicateKeys.add(key)
        duplicates.push(duplicate)
      }
    }

    for (const email of parsed.valid) {
      const key = email.toLowerCase()
      if (existing.has(key)) {
        if (!duplicateKeys.has(key)) {
          duplicateKeys.add(key)
          duplicates.push(email)
        }
        continue
      }

      existing.add(key)
      added.push(email)
    }

    if (added.length > 0) {
      setRecipients(field, [...current, ...added])
      markEdited(field)
    }

    return { added, duplicates, invalid: parsed.invalid }
  }

  /** Quita un destinatario por dirección, sin distinguir mayúsculas. */
  function removeRecipient(field: RecipientField, email: string): void {
    const key = email.trim().toLowerCase()
    const current = recipientsOf(field)
    const next = current.filter((candidate) => candidate.toLowerCase() !== key)

    if (next.length === current.length) {
      return
    }

    setRecipients(field, next)
    markEdited(field)
  }

  /** Vuelve a Para y CC tal como están en `clients.json`. */
  function restoreProfileRecipients(): void {
    to.value = [...profileTo.value]
    cc.value = [...profileCc.value]
    toEdited.value = false
    ccEdited.value = false
  }

  /** Marca el asunto como editado a mano y deja de usar el automático. */
  function setSubject(value: string): void {
    subject.value = value
  }

  /** Vuelve al asunto derivado de la plantilla y los datos actuales. */
  function restoreAutomaticSubject(): void {
    manualSubject.value = ''
    subjectEdited.value = false
  }

  return {
    to,
    cc,
    subject,
    automaticSubject,
    subjectEdited,
    toEdited,
    ccEdited,
    profileTo,
    profileCc,
    subjectUnresolved,
    toText,
    ccText,
    mailto,
    addRecipients,
    removeRecipient,
    restoreProfileRecipients,
    setSubject,
    restoreAutomaticSubject,
    resetFromClient,
  }
})
