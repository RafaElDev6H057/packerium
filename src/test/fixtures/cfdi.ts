/**
 * Fixtures ficticios de CFDI para las pruebas (Hito 5).
 *
 * No contienen datos fiscales reales: los RFC, el UUID y los nombres son
 * inventados y solo sirven para comprobar el parseo.
 */

export const FICTIONAL_UUID = 'AAAAAAAA-BBBB-CCCC-DDDD-EEEEEEEEEEEE'
export const FICTIONAL_UUID_SUFFIX = 'EEEEEEEEEEEE'
export const FICTIONAL_RFC_EMISOR = 'AAA010101AAA'
export const FICTIONAL_RFC_RECEPTOR = 'BBB020202BBB'

export interface CfdiFixtureOptions {
  /** Prefijo del comprobante y sus nodos (`cfdi`, `x`, ...). */
  comprobantePrefix?: string
  /** Prefijo del timbre fiscal (`tfd`, `y`, ...). */
  timbrePrefix?: string
  version?: '3.3' | '4.0'
  uuid?: string
  emisorRfc?: string | null
  receptorRfc?: string | null
  includeEmisor?: boolean
  includeReceptor?: boolean
  includeComplemento?: boolean
  /** UUID de cada TimbreFiscalDigital; por defecto, uno solo. */
  timbres?: string[]
}

/** Construye un CFDI mínimo pero bien formado para las pruebas. */
export function buildCfdiXml(options: CfdiFixtureOptions = {}): string {
  const {
    comprobantePrefix = 'cfdi',
    timbrePrefix = 'tfd',
    version = '4.0',
    uuid = FICTIONAL_UUID,
    emisorRfc = FICTIONAL_RFC_EMISOR,
    receptorRfc = FICTIONAL_RFC_RECEPTOR,
    includeEmisor = true,
    includeReceptor = true,
    includeComplemento = true,
    timbres = [uuid],
  } = options

  const namespace =
    version === '4.0'
      ? 'http://www.sat.gob.mx/cfd/4'
      : 'http://www.sat.gob.mx/cfd/3'
  const timbreNamespace = 'http://www.sat.gob.mx/TimbreFiscalDigital'

  const comprobante = comprobantePrefix ? `${comprobantePrefix}:` : ''
  const emisor = comprobantePrefix ? `${comprobantePrefix}:` : ''
  const receptor = comprobantePrefix ? `${comprobantePrefix}:` : ''
  const complemento = comprobantePrefix ? `${comprobantePrefix}:` : ''
  const timbre = timbrePrefix ? `${timbrePrefix}:` : ''

  const comprobanteNamespace = comprobantePrefix
    ? `xmlns:${comprobantePrefix}="${namespace}"`
    : `xmlns="${namespace}"`
  const timbreNamespaceAttribute = timbrePrefix
    ? `xmlns:${timbrePrefix}="${timbreNamespace}"`
    : `xmlns="${timbreNamespace}"`

  const emisorNode =
    includeEmisor && emisorRfc !== null
      ? `<${emisor}Emisor Rfc="${emisorRfc}" />`
      : includeEmisor
        ? `<${emisor}Emisor />`
        : ''

  const receptorNode =
    includeReceptor && receptorRfc !== null
      ? `<${receptor}Receptor Rfc="${receptorRfc}" />`
      : includeReceptor
        ? `<${receptor}Receptor />`
        : ''

  const timbreNodes = timbres
    .map((timbreUuid) => `<${timbre}TimbreFiscalDigital UUID="${timbreUuid}" />`)
    .join('')

  const complementoNode = includeComplemento
    ? `<${complemento}Complemento>${timbreNodes}</${complemento}Complemento>`
    : ''

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<${comprobante}Comprobante ${comprobanteNamespace} ${timbreNamespaceAttribute} Version="${version}">`,
    emisorNode,
    receptorNode,
    complementoNode,
    `</${comprobante}Comprobante>`,
  ].join('')
}
