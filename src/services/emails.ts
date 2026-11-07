/**
 * Servicio puro de correo (Hito 7).
 *
 * No depende de Vue ni de Pinia. La validación es deliberadamente simple y
 * tolerante: no pretende implementar el RFC completo, solo evitar errores
 * evidentes antes de abrir Gmail.
 */

/** Largo aproximado a partir del cual algunos clientes de correo truncan el mailto. */
export const MAILTO_MAX_LENGTH = 2000

/** Valida un correo con una regla simple: algo@dominio.con.algo. */
export function isValidEmail(value: string): boolean {
  const candidate = value.trim()
  if (candidate === '') {
    return false
  }

  return /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]+$/.test(candidate)
}

export interface RecipientParseResult {
  /** Correos válidos, ya recortados y sin duplicados. */
  valid: string[]
  /** Textos que no parecen correos; se devuelven para mostrarlos al usuario. */
  invalid: string[]
  /** Correos válidos repetidos dentro del mismo texto, omitidos. */
  duplicates: string[]
}

/**
 * Extrae los correos de un texto pegado.
 *
 * Acepta comas, puntos y coma, espacios y saltos de línea como separadores.
 * También entiende el formato `Nombre <persona@ejemplo.com>` y quita las
 * comillas o los ángulos que envuelvan a la dirección.
 */
export function parseRecipients(text: string): RecipientParseResult {
  if (text.trim() === '') {
    return { valid: [], invalid: [], duplicates: [] }
  }

  // Convierte `Nombre <correo>` en `,correo,` sin perder otros correos que
  // estén antes o después del nombre visible.
  const prepared = text.replace(
    /[^,;\n@<>]*<([^<>\n]+)>/g,
    (_match: string, inner: string): string => `,${inner.trim()},`,
  )

  const tokens = prepared.split(/[\s,;]+/)
  const valid: string[] = []
  const invalid: string[] = []
  const duplicates: string[] = []
  const seenValid = new Set<string>()
  const seenInvalid = new Set<string>()
  const seenDuplicates = new Set<string>()

  for (const token of tokens) {
    const candidate = cleanCandidate(token)
    if (candidate === '') {
      continue
    }

    if (!isValidEmail(candidate)) {
      const key = candidate.toLowerCase()
      if (!seenInvalid.has(key)) {
        seenInvalid.add(key)
        invalid.push(candidate)
      }
      continue
    }

    const key = candidate.toLowerCase()
    if (seenValid.has(key)) {
      if (!seenDuplicates.has(key)) {
        seenDuplicates.add(key)
        duplicates.push(candidate)
      }
      continue
    }

    seenValid.add(key)
    valid.push(candidate)
  }

  return { valid, invalid, duplicates }
}

/** Quita espacios, comillas y ángulos que envuelvan una dirección. */
function cleanCandidate(raw: string): string {
  let value = raw.trim()
  const angle = value.match(/<([^<>]*)>/)
  if (angle?.[1] !== undefined) {
    value = angle[1].trim()
  }

  value = value.replace(/^["'`<]+/, '').replace(/[>"'`]+$/, '').trim()
  return value
}

/**
 * Quita correos repetidos sin distinguir mayúsculas.
 *
 * Conserva la primera forma escrita y el orden de aparición.
 */
export function dedupeEmails(emails: readonly string[]): string[] {
  const result: string[] = []
  const seen = new Set<string>()

  for (const email of emails) {
    const trimmed = email.trim()
    if (trimmed === '') {
      continue
    }

    const key = trimmed.toLowerCase()
    if (seen.has(key)) {
      continue
    }

    seen.add(key)
    result.push(trimmed)
  }

  return result
}

/** Une destinatarios en el texto que se copia al portapapeles. */
export function joinRecipients(emails: readonly string[]): string {
  return emails
    .map((email) => email.trim())
    .filter((email) => email !== '')
    .join(', ')
}

export interface BuildMailtoInput {
  to: readonly string[]
  cc: readonly string[]
  subject: string
}

export interface MailtoResult {
  url: string
  tooLong: boolean
  warning: string | null
}

/**
 * Construye el enlace `mailto:` de respaldo (sin cuerpo ni adjuntos).
 *
 * Los destinatarios van separados por coma; CC y asunto se codifican con
 * `encodeURIComponent`, por lo que los espacios quedan como `%20` y nunca
 * como `+`.
 */
export function buildMailto(input: BuildMailtoInput): MailtoResult {
  const to = input.to
    .map((email) => email.trim())
    .filter((email) => email !== '')
    .join(',')
  const cc = joinRecipients(input.cc)
  const subject = input.subject

  const params: string[] = []
  if (cc !== '') {
    params.push(`cc=${encodeURIComponent(cc)}`)
  }
  if (subject !== '') {
    params.push(`subject=${encodeURIComponent(subject)}`)
  }

  const url = `mailto:${to}${params.length > 0 ? `?${params.join('&')}` : ''}`
  const tooLong = url.length > MAILTO_MAX_LENGTH

  return {
    url,
    tooLong,
    warning: tooLong
      ? `El enlace de correo es muy largo (${url.length} caracteres). Algunos visores pueden truncarlo; revisa los destinatarios y el asunto.`
      : null,
  }
}
