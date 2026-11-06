import {
  INVALID_FILE_NAME_CHARACTERS,
  MAX_BASE_NAME_LENGTH,
  sanitizeBaseName,
} from '@/services/naming'
import type { CfdiData } from '@/types/cfdi'
import type { TemplateVariable } from '@/types/client'

/**
 * Plantillas de asunto y nombre del ZIP (Hito 5).
 *
 * Servicio puro. Las variables sin valor se dejan visibles tal cual (por
 * ejemplo `{rfcEmisor}`) para que el usuario note que falta un dato; nunca se
 * produce `undefined` ni una cadena vacía engañosa.
 */

export type TemplateValues = Partial<
  Record<TemplateVariable, string | null | undefined>
>

const VARIABLE_PATTERN =
  /\{(uuidSuffix|uuid|rfcEmisor|rfcReceptor|clientName)\}/g

const UNRESOLVED_PATTERN =
  /\{(uuidSuffix|uuid|rfcEmisor|rfcReceptor|clientName)\}/g

/** Base de respaldo cuando la plantilla no produce un nombre utilizable. */
export const ZIP_FALLBACK_BASE_NAME = 'paquete'

/** Reemplaza las variables admitidas que tengan valor disponible. */
export function renderTemplate(
  template: string,
  values: TemplateValues,
): string {
  return template.replace(
    VARIABLE_PATTERN,
    (match: string, variable: string): string => {
      const value = values[variable as TemplateVariable]
      if (typeof value !== 'string' || value.trim() === '') {
        return match
      }
      return value
    },
  )
}

/** Arma los valores de plantilla a partir del cliente y del CFDI leído. */
export function buildTemplateValues(
  clientName: string,
  data: CfdiData | null,
): TemplateValues {
  return {
    uuidSuffix: data?.uuidSuffix ?? null,
    uuid: data?.uuid ?? null,
    rfcEmisor: data?.rfcEmisor ?? null,
    rfcReceptor: data?.rfcReceptor ?? null,
    clientName,
  }
}

/** Variables que quedaron sin sustituir en un texto ya renderizado. */
export function unresolvedTemplateVariables(
  rendered: string,
): TemplateVariable[] {
  const found: TemplateVariable[] = []
  for (const match of rendered.matchAll(UNRESOLVED_PATTERN)) {
    const variable = match[1] as TemplateVariable | undefined
    if (variable && !found.includes(variable)) {
      found.push(variable)
    }
  }
  return found
}

/** Quita caracteres de control (incluidos los que no se ven en pantalla). */
function removeControlCharacters(value: string): string {
  let result = ''
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0
    if (code > 31 && code !== 127) {
      result += character
    }
  }
  return result
}

/**
 * Aplica las reglas de `naming.ts` a la base del ZIP: quita caracteres
 * inválidos, colapsa espacios, recorta a la longitud máxima y evita que quede
 * vacía. La extensión `.zip` se agrega siempre.
 */
export function sanitizeZipBaseName(value: string): string {
  let base = value
  for (const character of INVALID_FILE_NAME_CHARACTERS) {
    base = base.split(character).join('-')
  }

  base = sanitizeBaseName(removeControlCharacters(base))
  base = base.replace(/\.+$/, '').trim()

  if (base.length > MAX_BASE_NAME_LENGTH) {
    base = base.slice(0, MAX_BASE_NAME_LENGTH).trimEnd()
  }

  return base === '' ? ZIP_FALLBACK_BASE_NAME : base
}

/** Nombre final del ZIP: plantilla renderizada + `.zip`, ya saneada. */
export function renderZipFileName(
  template: string,
  values: TemplateValues,
): string {
  return `${sanitizeZipBaseName(renderTemplate(template, values))}.zip`
}
