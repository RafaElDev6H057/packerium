import type { CfdiData, CfdiParseResult } from '@/types/cfdi'

/**
 * Lectura del CFDI (Hito 5).
 *
 * Servicio puro: usa `DOMParser` nativo y no depende de Vue ni de Pinia.
 * Resuelve los nodos por namespace/localName para tolerar prefijos distintos
 * (`cfdi:`, `x:`, sin prefijo…). Nunca lanza excepciones: devuelve una unión
 * discriminada con mensajes en español.
 */

/** Quita el BOM inicial y los espacios sobrantes. */
function normalizeXmlText(xmlText: string): string {
  return xmlText.replace(/^\uFEFF/, '').trim()
}

/**
 * Elementos descendientes cuyo `localName` coincide. Se intenta primero por
 * namespace (`*`) y, si el entorno no lo soporta, se recorre el árbol.
 */
function elementsByLocalName(
  root: Document | Element,
  localName: string,
): Element[] {
  const byNamespace = root.getElementsByTagNameNS('*', localName)
  if (byNamespace.length > 0) {
    return Array.from(byNamespace)
  }

  const matches: Element[] = []
  const all = root.getElementsByTagName('*')
  for (let index = 0; index < all.length; index += 1) {
    const element = all.item(index)
    if (element?.localName === localName) {
      matches.push(element)
    }
  }
  return matches
}

function firstByLocalName(
  root: Document | Element,
  localName: string,
): Element | null {
  return elementsByLocalName(root, localName)[0] ?? null
}

/** Atributo saneado; `null` si no existe o queda vacío. */
function readAttribute(element: Element | null, name: string): string | null {
  if (!element) {
    return null
  }
  const value = element.getAttribute(name)?.trim() ?? ''
  return value === '' ? null : value
}

/** Extrae la parte del UUID después del último guion. */
function suffixFromUuid(uuid: string): string | null {
  const lastHyphen = uuid.lastIndexOf('-')
  if (lastHyphen < 0 || lastHyphen === uuid.length - 1) {
    return null
  }
  return uuid.slice(lastHyphen + 1)
}

/** Timbres fiscales que viven dentro de un nodo `Complemento`. */
function findTimbres(comprobante: Element): Element[] {
  const complements = elementsByLocalName(comprobante, 'Complemento')
  const timbres: Element[] = []

  for (const complement of complements) {
    timbres.push(...elementsByLocalName(complement, 'TimbreFiscalDigital'))
  }

  return timbres
}

function readRfc(
  comprobante: Element,
  localName: 'Emisor' | 'Receptor',
  label: string,
  warnings: string[],
): string | null {
  const node = firstByLocalName(comprobante, localName)
  if (!node) {
    warnings.push(
      `No se encontró el nodo ${label}; su RFC quedará vacío en la vista previa.`,
    )
    return null
  }

  const rfc = readAttribute(node, 'Rfc')
  if (!rfc) {
    warnings.push(
      `El nodo ${label} no tiene atributo Rfc; su RFC quedará vacío en la vista previa.`,
    )
    return null
  }

  return rfc
}

/**
 * Parsea un XML de CFDI 3.3 o 4.0 y extrae UUID, sufijo, RFC emisor y receptor.
 *
 * El UUID del timbre fiscal es el único dato imprescindible. Si falta el RFC
 * de alguna parte, se devuelve `ok: true` con `null` y una advertencia.
 */
export function parseCfdi(xmlText: string): CfdiParseResult {
  const text = normalizeXmlText(xmlText)

  if (text === '') {
    return { ok: false, error: 'El archivo XML está vacío.' }
  }

  let document: Document
  try {
    document = new DOMParser().parseFromString(text, 'application/xml')
  } catch {
    return {
      ok: false,
      error: 'No se pudo leer el XML. Revisa que el archivo no esté dañado.',
    }
  }

  if (
    !document.documentElement ||
    firstByLocalName(document, 'parsererror') !== null
  ) {
    return {
      ok: false,
      error:
        'El XML está mal formado. Revisa que sea el archivo original de la factura.',
    }
  }

  const comprobante = firstByLocalName(document, 'Comprobante')
  if (!comprobante) {
    return {
      ok: false,
      error: 'El XML no contiene un Comprobante (CFDI).',
    }
  }

  const timbres = findTimbres(comprobante)
  if (timbres.length === 0) {
    return {
      ok: false,
      error: 'El XML no contiene un Timbre Fiscal Digital dentro de Complemento.',
    }
  }

  const warnings: string[] = []
  if (timbres.length > 1) {
    warnings.push(
      `El XML contiene ${timbres.length} timbres fiscales; se usó el primero.`,
    )
  }

  const uuid = readAttribute(timbres[0] ?? null, 'UUID')
  if (!uuid) {
    return {
      ok: false,
      error: 'El Timbre Fiscal Digital no tiene UUID.',
    }
  }

  const uuidSuffix = suffixFromUuid(uuid)
  if (!uuidSuffix) {
    warnings.push(
      'El UUID no tiene un sufijo después del último guion; se usó el UUID completo como sufijo.',
    )
  }

  const data: CfdiData = {
    uuid,
    uuidSuffix: uuidSuffix ?? uuid,
    rfcEmisor: readRfc(comprobante, 'Emisor', 'Emisor', warnings),
    rfcReceptor: readRfc(comprobante, 'Receptor', 'Receptor', warnings),
  }

  return { ok: true, data, warnings }
}
