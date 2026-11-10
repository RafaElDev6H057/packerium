import { TEMPLATE_VARIABLES } from '@/types/client'
import type {
  ClientConfig,
  ClientDefaults,
  ClientsConfig,
  DocumentDefinition,
  DocumentKind,
} from '@/types/client'

/** Validación de `src/data/clients.json` (sin dependencias externas). */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const DOCUMENT_KINDS: readonly DocumentKind[] = ['pdf', 'xml', 'image', 'other']
const PAIRING_VARIABLES: readonly string[] = [...TEMPLATE_VARIABLES, 'pairedBaseName']

export interface ConfigValidationSuccess {
  ok: true
  config: ClientsConfig
  warnings: string[]
}

export interface ConfigValidationFailure {
  ok: false
  errors: string[]
  warnings: string[]
}

export type ConfigValidationResult = ConfigValidationSuccess | ConfigValidationFailure

interface ParseContext {
  errors: string[]
  warnings: string[]
}

/**
 * Valida y normaliza la configuración completa. Devuelve todos los errores
 * encontrados (en español) para poder mostrarlos en pantalla.
 */
export function parseClientsConfig(input: unknown): ConfigValidationResult {
  const ctx: ParseContext = { errors: [], warnings: [] }

  if (!isRecord(input)) {
    return {
      ok: false,
      errors: ['La configuración debe ser un objeto JSON.'],
      warnings: [],
    }
  }

  if (input.version !== 1) {
    ctx.errors.push('"version" debe ser 1.')
  }

  const defaults = parseDefaults(input.defaults, ctx)
  if (!defaults) {
    return { ok: false, errors: ctx.errors, warnings: ctx.warnings }
  }

  const renameSuggestions = parseRenameSuggestions(input.renameSuggestions, ctx)
  const satVerifyUrl = parseSatVerifyUrl(input.satVerifyUrl, ctx)

  const clients: ClientConfig[] = []
  if (!Array.isArray(input.clients) || input.clients.length === 0) {
    ctx.errors.push('"clients" debe ser un arreglo con al menos un cliente.')
  } else {
    const seenIds = new Set<string>()
    input.clients.forEach((rawClient, index) => {
      const client = parseClient(rawClient, index, seenIds, ctx)
      if (client) clients.push(client)
    })
  }

  if (ctx.errors.length > 0) {
    return { ok: false, errors: ctx.errors, warnings: ctx.warnings }
  }

  return {
    ok: true,
    config: {
      version: 1,
      defaults,
      renameSuggestions,
      satVerifyUrl,
      clients,
    },
    warnings: ctx.warnings,
  }
}

function parseDefaults(raw: unknown, ctx: ParseContext): ClientDefaults | null {
  if (!isRecord(raw)) {
    ctx.errors.push('"defaults" debe ser un objeto.')
    return null
  }

  const errorsBefore = ctx.errors.length

  const cc = checkEmailList(raw.cc, 'defaults.cc', ctx)
  if (cc !== null && cc.length === 0) {
    ctx.errors.push('defaults.cc: debe incluir al menos un correo (el CC siempre está presente).')
  }

  const subjectTemplate = readTemplate(
    raw.subjectTemplate,
    'defaults.subjectTemplate',
    TEMPLATE_VARIABLES,
    ctx,
  )
  const body = readString(raw.body, 'defaults.body', ctx)
  const zipNameTemplate = readTemplate(
    raw.zipNameTemplate,
    'defaults.zipNameTemplate',
    TEMPLATE_VARIABLES,
    ctx,
  )

  if (
    ctx.errors.length > errorsBefore ||
    !cc ||
    subjectTemplate === null ||
    body === null ||
    zipNameTemplate === null
  ) {
    return null
  }

  if (zipNameTemplate.toLowerCase().endsWith('.zip')) {
    ctx.warnings.push(
      'defaults.zipNameTemplate: no incluyas la extensión ".zip"; se agrega automáticamente.',
    )
  }

  return { cc, subjectTemplate, body, zipNameTemplate }
}

function parseClient(
  raw: unknown,
  index: number,
  seenIds: Set<string>,
  ctx: ParseContext,
): ClientConfig | null {
  const position = `clients[${index}]`
  if (!isRecord(raw)) {
    ctx.errors.push(`${position}: debe ser un objeto.`)
    return null
  }

  const errorsBefore = ctx.errors.length

  const name = readNonEmptyString(raw.name, `${position}.name`, ctx)
  const label = name ? `${position} (${name})` : position

  const id = readNonEmptyString(raw.id, `${label}.id`, ctx)
  if (id) {
    if (!ID_PATTERN.test(id)) {
      ctx.errors.push(
        `${label}.id: usa minúsculas, números y guiones (por ejemplo "pipas-ledesma").`,
      )
    } else if (seenIds.has(id)) {
      ctx.errors.push(`${label}.id: el id "${id}" está repetido.`)
    } else {
      seenIds.add(id)
    }
  }

  const to: string[] = []
  if (raw.to === undefined) {
    ctx.warnings.push(
      `${label}.to: no hay destinatarios "Para"; podrás escribirlos en pantalla.`,
    )
  } else {
    const parsedTo = checkEmailList(raw.to, `${label}.to`, ctx)
    if (parsedTo) {
      to.push(...parsedTo)
      if (parsedTo.length === 0) {
        ctx.warnings.push(`${label}.to: la lista de destinatarios está vacía.`)
      }
    }
  }

  let cc: string[] | undefined
  if (raw.cc !== undefined) {
    const parsedCc = checkEmailList(raw.cc, `${label}.cc`, ctx)
    if (parsedCc) {
      cc = parsedCc
      if (parsedCc.length === 0) {
        ctx.warnings.push(`${label}.cc: la lista de CC está vacía; se enviará sin copia oculta.`)
      }
    }
  }

  const subjectTemplate = readOptionalTemplate(
    raw.subjectTemplate,
    `${label}.subjectTemplate`,
    TEMPLATE_VARIABLES,
    ctx,
  )
  const body = readOptionalString(raw.body, `${label}.body`, ctx)
  const zipNameTemplate = readOptionalTemplate(
    raw.zipNameTemplate,
    `${label}.zipNameTemplate`,
    TEMPLATE_VARIABLES,
    ctx,
  )
  const showSatHelper = readOptionalBoolean(raw.showSatHelper, `${label}.showSatHelper`, ctx)
  const documents = parseDocuments(raw.documents, label, ctx)

  if (!id || !name || !documents || ctx.errors.length > errorsBefore) {
    return null
  }

  const client: ClientConfig = { id, name, to, documents }
  if (cc !== undefined) client.cc = cc
  if (subjectTemplate !== undefined) client.subjectTemplate = subjectTemplate
  if (body !== undefined) client.body = body
  if (zipNameTemplate !== undefined) client.zipNameTemplate = zipNameTemplate
  if (showSatHelper !== undefined) client.showSatHelper = showSatHelper
  return client
}

function parseDocuments(
  raw: unknown,
  label: string,
  ctx: ParseContext,
): DocumentDefinition[] | null {
  if (!Array.isArray(raw) || raw.length === 0) {
    ctx.errors.push(`${label}.documents: debe ser un arreglo con al menos un documento.`)
    return null
  }

  const errorsBefore = ctx.errors.length
  const documents: DocumentDefinition[] = []
  const keys = new Set<string>()

  raw.forEach((item, index) => {
    const document = parseDocument(item, `${label}.documents[${index}]`, keys, ctx)
    if (document) documents.push(document)
  })

  const byKey = new Map(documents.map((document) => [document.key, document]))

  documents.forEach((document) => {
    const field = `${label}.documents[${document.key}]`

    if (document.pairsWith === undefined) {
      if (document.autoRenameTemplate !== undefined) {
        ctx.errors.push(`${field}: autoRenameTemplate requiere pairsWith.`)
      }
      return
    }

    if (document.pairsWith === document.key) {
      ctx.errors.push(`${field}: un documento no puede emparejarse consigo mismo.`)
    } else if (!byKey.has(document.pairsWith)) {
      ctx.errors.push(
        `${field}: pairsWith apunta a "${document.pairsWith}", que no existe en este cliente.`,
      )
    }

    if (document.autoRenameTemplate === undefined) {
      ctx.errors.push(`${field}: pairsWith requiere autoRenameTemplate.`)
    } else if (!document.autoRenameTemplate.includes('{pairedBaseName}')) {
      ctx.warnings.push(
        `${field}: autoRenameTemplate no usa {pairedBaseName}; el nombre no cambiará al renombrar el documento emparejado.`,
      )
    }
  })

  const invoiceDocuments = documents.filter(
    (document) => document.matchCfdiUuid === true,
  )
  invoiceDocuments.slice(1).forEach((document) => {
    ctx.errors.push(
      `${label}.documents[${document.key}].matchCfdiUuid: solo un documento por cliente puede recibir la factura por UUID.`,
    )
  })

  const firstInvoice = invoiceDocuments[0]
  if (firstInvoice && !documents.some((document) => document.isCfdiSource)) {
    ctx.warnings.push(
      `${label}.documents[${firstInvoice.key}].matchCfdiUuid: el cliente no tiene un documento isCfdiSource; no se podrá leer el UUID para asignar la factura.`,
    )
  }

  if (ctx.errors.length > errorsBefore) {
    return null
  }

  return documents
}

function parseDocument(
  raw: unknown,
  label: string,
  keys: Set<string>,
  ctx: ParseContext,
): DocumentDefinition | null {
  if (!isRecord(raw)) {
    ctx.errors.push(`${label}: debe ser un objeto.`)
    return null
  }

  const errorsBefore = ctx.errors.length

  const key = readNonEmptyString(raw.key, `${label}.key`, ctx)
  if (key) {
    if (!ID_PATTERN.test(key)) {
      ctx.errors.push(`${label}.key: usa minúsculas, números y guiones (por ejemplo "factura").`)
    } else if (keys.has(key)) {
      ctx.errors.push(`${label}.key: la clave "${key}" está repetida en este cliente.`)
    } else {
      keys.add(key)
    }
  }

  const documentLabel = readNonEmptyString(raw.label, `${label}.label`, ctx)
  const isCfdiSource = readBoolean(raw.isCfdiSource, false, `${label}.isCfdiSource`, ctx)
  const required = readBoolean(raw.required, true, `${label}.required`, ctx)
  const multiple = readBoolean(raw.multiple, false, `${label}.multiple`, ctx)
  const matchCfdiUuid = readOptionalBoolean(
    raw.matchCfdiUuid,
    `${label}.matchCfdiUuid`,
    ctx,
  )

  let kind: DocumentKind = isCfdiSource ? 'xml' : 'other'
  if (raw.kind !== undefined) {
    if (typeof raw.kind === 'string' && isDocumentKind(raw.kind)) {
      kind = raw.kind
    } else {
      ctx.errors.push(`${label}.kind: valores permitidos: ${DOCUMENT_KINDS.join(', ')}.`)
    }
  } else if (matchCfdiUuid === true && !isCfdiSource) {
    // Un documento que recibe la factura por UUID se infiere como PDF.
    kind = 'pdf'
  }

  if (isCfdiSource && kind !== 'xml') {
    ctx.warnings.push(
      `${label}: isCfdiSource está activo en un documento que no es de tipo "xml".`,
    )
  }

  if (matchCfdiUuid === true) {
    if (kind !== 'pdf') {
      ctx.errors.push(
        `${label}.matchCfdiUuid: solo se permite en un documento de tipo "pdf".`,
      )
    }
    if (multiple) {
      ctx.errors.push(
        `${label}.matchCfdiUuid: el documento no puede ser múltiple.`,
      )
    }
  }

  const pairsWith = readOptionalString(raw.pairsWith, `${label}.pairsWith`, ctx)
  const autoRenameTemplate = readOptionalTemplate(
    raw.autoRenameTemplate,
    `${label}.autoRenameTemplate`,
    PAIRING_VARIABLES,
    ctx,
  )

  if (!key || !documentLabel || ctx.errors.length > errorsBefore) {
    return null
  }

  const document: DocumentDefinition = {
    key,
    label: documentLabel,
    kind,
    required,
    multiple,
    isCfdiSource,
    matchCfdiUuid: matchCfdiUuid === true,
  }
  if (pairsWith !== undefined) document.pairsWith = pairsWith
  if (autoRenameTemplate !== undefined) document.autoRenameTemplate = autoRenameTemplate
  return document
}

function parseRenameSuggestions(raw: unknown, ctx: ParseContext): string[] {
  if (!Array.isArray(raw)) {
    ctx.errors.push('"renameSuggestions" debe ser un arreglo de textos.')
    return []
  }

  const suggestions: string[] = []
  raw.forEach((item, index) => {
    if (!isNonEmptyString(item)) {
      ctx.errors.push(`renameSuggestions[${index}]: debe ser un texto no vacío.`)
      return
    }
    const suggestion = item.trim()
    if (suggestions.includes(suggestion)) {
      ctx.warnings.push(`renameSuggestions[${index}]: la sugerencia "${suggestion}" está repetida.`)
      return
    }
    suggestions.push(suggestion)
  })

  return suggestions
}

function parseSatVerifyUrl(raw: unknown, ctx: ParseContext): string {
  if (!isNonEmptyString(raw)) {
    ctx.errors.push('"satVerifyUrl": debe ser una URL válida.')
    return ''
  }

  try {
    const url = new URL(raw)
    if (url.protocol !== 'https:') {
      ctx.warnings.push('"satVerifyUrl": se recomienda una URL https.')
    }
    return raw
  } catch {
    ctx.errors.push('"satVerifyUrl": no es una URL válida.')
    return ''
  }
}

function checkEmailList(value: unknown, field: string, ctx: ParseContext): string[] | null {
  if (!Array.isArray(value)) {
    ctx.errors.push(`${field}: debe ser un arreglo de correos.`)
    return null
  }

  const emails: string[] = []
  value.forEach((item, index) => {
    if (typeof item !== 'string' || !EMAIL_PATTERN.test(item.trim())) {
      ctx.errors.push(`${field}[${index}]: correo inválido.`)
      return
    }
    const email = item.trim()
    if (!emails.includes(email)) {
      emails.push(email)
    }
  })

  return emails
}

function readTemplate(
  value: unknown,
  field: string,
  allowed: readonly string[],
  ctx: ParseContext,
): string | null {
  if (!isNonEmptyString(value)) {
    ctx.errors.push(`${field}: debe ser un texto no vacío.`)
    return null
  }

  checkTemplate(value, allowed, field, ctx)
  return value
}

function readOptionalTemplate(
  value: unknown,
  field: string,
  allowed: readonly string[],
  ctx: ParseContext,
): string | undefined {
  if (value === undefined) {
    return undefined
  }
  return readTemplate(value, field, allowed, ctx) ?? undefined
}

function checkTemplate(
  template: string,
  allowed: readonly string[],
  field: string,
  ctx: ParseContext,
): void {
  const allowedList = allowed.map((variable) => `{${variable}}`).join(', ')

  for (const match of template.matchAll(/\{([^{}]*)\}/g)) {
    const variable = match[1] ?? ''
    if (!allowed.includes(variable)) {
      ctx.errors.push(
        `${field}: variable de plantilla desconocida "{${variable}}". Permitidas: ${allowedList}.`,
      )
    }
  }
}

function readString(value: unknown, field: string, ctx: ParseContext): string | null {
  if (typeof value !== 'string') {
    ctx.errors.push(`${field}: debe ser un texto.`)
    return null
  }
  return value
}

function readOptionalString(
  value: unknown,
  field: string,
  ctx: ParseContext,
): string | undefined {
  if (value === undefined) {
    return undefined
  }
  return readString(value, field, ctx) ?? undefined
}

function readNonEmptyString(value: unknown, field: string, ctx: ParseContext): string | null {
  if (!isNonEmptyString(value)) {
    ctx.errors.push(`${field}: debe ser un texto no vacío.`)
    return null
  }
  return value.trim()
}

function readBoolean(
  value: unknown,
  fallback: boolean,
  field: string,
  ctx: ParseContext,
): boolean {
  if (value === undefined) {
    return fallback
  }
  if (typeof value !== 'boolean') {
    ctx.errors.push(`${field}: debe ser true o false.`)
    return fallback
  }
  return value
}

function readOptionalBoolean(
  value: unknown,
  field: string,
  ctx: ParseContext,
): boolean | undefined {
  if (value === undefined) {
    return undefined
  }
  if (typeof value !== 'boolean') {
    ctx.errors.push(`${field}: debe ser true o false.`)
    return undefined
  }
  return value
}

function isDocumentKind(value: string): value is DocumentKind {
  return (DOCUMENT_KINDS as readonly string[]).includes(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
