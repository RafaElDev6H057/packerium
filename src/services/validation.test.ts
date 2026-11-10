import { describe, expect, it } from 'vitest'

import rawConfig from '@/data/clients.json'

import { loadClientsConfig } from './clients'
import { parseClientsConfig } from './validation'

/** Configuración mínima válida para las pruebas (fixtures ficticios, sin datos reales). */
function createConfig(overrides: Record<string, unknown> = {}): unknown {
  return {
    version: 1,
    defaults: {
      cc: ['cc@example.com'],
      subjectTemplate: 'BARLET - {uuidSuffix}',
      body: '',
      zipNameTemplate: '{uuidSuffix}',
    },
    renameSuggestions: ['REMISION'],
    satVerifyUrl: 'https://verificacfdi.facturaelectronica.sat.gob.mx/',
    clients: [
      {
        id: 'acme',
        name: 'Acme',
        to: ['para@example.com'],
        documents: [{ key: 'factura', label: 'Factura' }],
      },
    ],
    ...overrides,
  }
}

function expectValid(input: unknown) {
  const result = parseClientsConfig(input)
  if (!result.ok) {
    throw new Error(`Se esperaba una configuración válida:\n${result.errors.join('\n')}`)
  }
  return result
}

function expectInvalid(input: unknown) {
  const result = parseClientsConfig(input)
  if (result.ok) {
    throw new Error('Se esperaba una configuración inválida, pero pasó la validación.')
  }
  return result
}

describe('parseClientsConfig', () => {
  it('acepta el clients.json real del proyecto', () => {
    const result = expectValid(rawConfig)

    expect(result.config.clients.map((client) => client.id)).toEqual([
      'pipas-ledesma',
      'ossa',
      'dicom',
      'jrc',
    ])
  })

  it('normaliza los valores por defecto de los documentos', () => {
    const result = expectValid(createConfig())
    const document = result.config.clients[0]?.documents[0]

    expect(document).toMatchObject({
      key: 'factura',
      kind: 'other',
      required: true,
      multiple: false,
      isCfdiSource: false,
    })
  })

  it('infiere kind "xml" cuando isCfdiSource es true', () => {
    const config = createConfig({
      clients: [
        {
          id: 'acme',
          name: 'Acme',
          to: ['para@example.com'],
          documents: [
            { key: 'xml', label: 'XML', isCfdiSource: true },
            { key: 'factura', label: 'Factura' },
          ],
        },
      ],
    })

    const result = expectValid(config)
    expect(result.config.clients[0]?.documents[0]?.kind).toBe('xml')
  })

  it('infiere kind "pdf" cuando matchCfdiUuid es true', () => {
    const config = createConfig({
      clients: [
        {
          id: 'acme',
          name: 'Acme',
          to: ['para@example.com'],
          documents: [
            { key: 'factura', label: 'Factura', matchCfdiUuid: true },
            { key: 'xml', label: 'XML', isCfdiSource: true },
          ],
        },
      ],
    })

    const result = expectValid(config)
    const document = result.config.clients[0]?.documents[0]

    expect(document).toMatchObject({ kind: 'pdf', matchCfdiUuid: true })
  })

  it('rechaza un matchCfdiUuid que no es booleano', () => {
    const config = createConfig({
      clients: [
        {
          id: 'acme',
          name: 'Acme',
          to: ['para@example.com'],
          documents: [
            {
              key: 'factura',
              label: 'Factura',
              matchCfdiUuid: 'sí',
            },
          ],
        },
      ],
    })

    const result = expectInvalid(config)
    expect(result.errors.join(' ')).toContain('matchCfdiUuid')
    expect(result.errors.join(' ')).toContain('true o false')
  })

  it('rechaza matchCfdiUuid en un documento que no es PDF', () => {
    const config = createConfig({
      clients: [
        {
          id: 'acme',
          name: 'Acme',
          to: ['para@example.com'],
          documents: [
            {
              key: 'factura',
              label: 'Factura',
              kind: 'other',
              matchCfdiUuid: true,
            },
          ],
        },
      ],
    })

    const result = expectInvalid(config)
    expect(result.errors.join(' ')).toContain('tipo "pdf"')
  })

  it('rechaza matchCfdiUuid en un documento múltiple', () => {
    const config = createConfig({
      clients: [
        {
          id: 'acme',
          name: 'Acme',
          to: ['para@example.com'],
          documents: [
            {
              key: 'factura',
              label: 'Factura',
              kind: 'pdf',
              multiple: true,
              matchCfdiUuid: true,
            },
          ],
        },
      ],
    })

    const result = expectInvalid(config)
    expect(result.errors.join(' ')).toContain('no puede ser múltiple')
  })

  it('rechaza dos documentos con matchCfdiUuid en el mismo cliente', () => {
    const config = createConfig({
      clients: [
        {
          id: 'acme',
          name: 'Acme',
          to: ['para@example.com'],
          documents: [
            {
              key: 'factura',
              label: 'Factura',
              kind: 'pdf',
              matchCfdiUuid: true,
            },
            {
              key: 'factura-2',
              label: 'Factura 2',
              kind: 'pdf',
              matchCfdiUuid: true,
            },
            { key: 'xml', label: 'XML', isCfdiSource: true },
          ],
        },
      ],
    })

    const result = expectInvalid(config)
    expect(result.errors.join(' ')).toContain('solo un documento')
  })

  it('avisa, sin bloquear, si matchCfdiUuid no tiene isCfdiSource', () => {
    const config = createConfig({
      clients: [
        {
          id: 'acme',
          name: 'Acme',
          to: ['para@example.com'],
          documents: [
            {
              key: 'factura',
              label: 'Factura',
              kind: 'pdf',
              matchCfdiUuid: true,
            },
          ],
        },
      ],
    })

    const result = expectValid(config)
    expect(result.warnings.join(' ')).toContain('isCfdiSource')
  })

  it('rechaza una versión distinta de 1', () => {
    const result = expectInvalid(createConfig({ version: 2 }))
    expect(result.errors).toContain('"version" debe ser 1.')
  })

  it('rechaza ids de cliente repetidos', () => {
    const config = createConfig({
      clients: [
        {
          id: 'acme',
          name: 'Acme',
          to: ['para@example.com'],
          documents: [{ key: 'factura', label: 'Factura' }],
        },
        {
          id: 'acme',
          name: 'Acme duplicado',
          to: ['otro@example.com'],
          documents: [{ key: 'factura', label: 'Factura' }],
        },
      ],
    })

    const result = expectInvalid(config)
    expect(result.errors.join(' ')).toContain('está repetido')
  })

  it('rechaza correos inválidos', () => {
    const config = createConfig({
      clients: [
        {
          id: 'acme',
          name: 'Acme',
          to: ['no-es-un-correo'],
          documents: [{ key: 'factura', label: 'Factura' }],
        },
      ],
    })

    const result = expectInvalid(config)
    expect(result.errors.join(' ')).toContain('correo inválido')
  })

  it('rechaza un defaults.cc vacío (el CC siempre está presente)', () => {
    const config = createConfig({
      defaults: {
        cc: [],
        subjectTemplate: 'BARLET - {uuidSuffix}',
        body: '',
        zipNameTemplate: '{uuidSuffix}',
      },
    })

    const result = expectInvalid(config)
    expect(result.errors.join(' ')).toContain('defaults.cc')
  })

  it('rechaza variables de plantilla desconocidas', () => {
    const config = createConfig({
      defaults: {
        cc: ['cc@example.com'],
        subjectTemplate: 'BARLET - {uuidSuffix} {cliente}',
        body: '',
        zipNameTemplate: '{uuidSuffix}',
      },
    })

    const result = expectInvalid(config)
    expect(result.errors.join(' ')).toContain('{cliente}')
  })

  it('exige que pairsWith apunte a un documento existente', () => {
    const config = createConfig({
      clients: [
        {
          id: 'acme',
          name: 'Acme',
          to: ['para@example.com'],
          documents: [
            {
              key: 'remision',
              label: 'Remisiones',
              multiple: true,
              pairsWith: 'oc',
              autoRenameTemplate: 'Remision {pairedBaseName}',
            },
          ],
        },
      ],
    })

    const result = expectInvalid(config)
    expect(result.errors.join(' ')).toContain('"oc"')
  })

  it('rechaza autoRenameTemplate sin pairsWith', () => {
    const config = createConfig({
      clients: [
        {
          id: 'acme',
          name: 'Acme',
          to: ['para@example.com'],
          documents: [
            {
              key: 'remision',
              label: 'Remisión',
              autoRenameTemplate: 'Remision {pairedBaseName}',
            },
          ],
        },
      ],
    })

    const result = expectInvalid(config)
    expect(result.errors.join(' ')).toContain('autoRenameTemplate requiere pairsWith')
  })

  it('rechaza claves de documento repetidas dentro de un cliente', () => {
    const config = createConfig({
      clients: [
        {
          id: 'acme',
          name: 'Acme',
          to: ['para@example.com'],
          documents: [
            { key: 'factura', label: 'Factura' },
            { key: 'factura', label: 'Factura repetida' },
          ],
        },
      ],
    })

    const result = expectInvalid(config)
    expect(result.errors.join(' ')).toContain('está repetida')
  })

  it('avisa (sin bloquear) cuando un cliente no tiene destinatarios', () => {
    const config = createConfig({
      clients: [
        {
          id: 'acme',
          name: 'Acme',
          to: [],
          documents: [{ key: 'factura', label: 'Factura' }],
        },
      ],
    })

    const result = expectValid(config)
    expect(result.warnings.join(' ')).toContain('destinatarios')
  })

  it('no lanza con entradas que no son objetos', () => {
    expect(parseClientsConfig(null).ok).toBe(false)
    expect(parseClientsConfig('texto').ok).toBe(false)
    expect(parseClientsConfig([]).ok).toBe(false)
  })
})

describe('loadClientsConfig', () => {
  it('resuelve la herencia de defaults', () => {
    const result = loadClientsConfig({
      version: 1,
      defaults: {
        cc: ['cc.default@ejemplo.test'],
        subjectTemplate: 'ENTREGA - {uuidSuffix}',
        body: 'Cuerpo por defecto',
        zipNameTemplate: 'paquete-{uuidSuffix}',
      },
      renameSuggestions: ['REMISION'],
      satVerifyUrl: 'https://verificacfdi.facturaelectronica.sat.gob.mx/',
      clients: [
        {
          id: 'hereda',
          name: 'Cliente que hereda',
          to: ['cliente@ejemplo.test'],
          documents: [{ key: 'factura', label: 'Factura' }],
        },
      ],
    })
    if (!result.ok) {
      throw new Error(result.errors.join('\n'))
    }

    const client = result.data.clients.find((candidate) => candidate.id === 'hereda')
    expect(client).toMatchObject({
      cc: ['cc.default@ejemplo.test'],
      subjectTemplate: 'ENTREGA - {uuidSuffix}',
      body: 'Cuerpo por defecto',
      zipNameTemplate: 'paquete-{uuidSuffix}',
      showSatHelper: false,
    })
  })

  it('respeta los valores propios del cliente', () => {
    const result = loadClientsConfig({
      version: 1,
      defaults: {
        cc: ['cc.default@ejemplo.test'],
        subjectTemplate: 'ENTREGA - {uuidSuffix}',
        body: 'Cuerpo por defecto',
        zipNameTemplate: 'paquete-{uuidSuffix}',
      },
      renameSuggestions: ['REMISION'],
      satVerifyUrl: 'https://verificacfdi.facturaelectronica.sat.gob.mx/',
      clients: [
        {
          id: 'propio',
          name: 'Cliente con valores propios',
          to: ['cliente@ejemplo.test'],
          cc: ['cc.propio@ejemplo.test'],
          subjectTemplate: 'PROPIO - {uuidSuffix}',
          body: 'Cuerpo propio',
          zipNameTemplate: 'propio-{uuidSuffix}',
          showSatHelper: true,
          documents: [{ key: 'factura', label: 'Factura' }],
        },
      ],
    })
    if (!result.ok) {
      throw new Error(result.errors.join('\n'))
    }

    const client = result.data.clients.find((candidate) => candidate.id === 'propio')
    expect(client).toMatchObject({
      to: ['cliente@ejemplo.test'],
      cc: ['cc.propio@ejemplo.test'],
      subjectTemplate: 'PROPIO - {uuidSuffix}',
      body: 'Cuerpo propio',
      zipNameTemplate: 'propio-{uuidSuffix}',
      showSatHelper: true,
    })
  })

  it('marca la ayuda SAT solo en JRC', () => {
    const result = loadClientsConfig(rawConfig)
    if (!result.ok) {
      throw new Error(result.errors.join('\n'))
    }

    const withHelper = result.data.clients
      .filter((client) => client.showSatHelper)
      .map((client) => client.id)

    expect(withHelper).toEqual(['jrc'])
  })

  it('reconoce la factura por UUID en los cuatro perfiles reales', () => {
    const result = loadClientsConfig(rawConfig)
    if (!result.ok) {
      throw new Error(result.errors.join('\n'))
    }

    const invoices = result.data.clients.map((client) => ({
      id: client.id,
      key: client.documents.find((document) => document.matchCfdiUuid)
        ?.key,
    }))

    expect(invoices).toEqual([
      { id: 'pipas-ledesma', key: 'factura' },
      { id: 'ossa', key: 'factura' },
      { id: 'dicom', key: 'factura' },
      { id: 'jrc', key: 'factura' },
    ])
  })

  it('configura el emparejamiento OC ↔ remisión en OSSA', () => {
    const result = loadClientsConfig(rawConfig)
    if (!result.ok) {
      throw new Error(result.errors.join('\n'))
    }

    const ossa = result.data.clients.find((client) => client.id === 'ossa')
    const remision = ossa?.documents.find((document) => document.key === 'remision')

    expect(remision).toMatchObject({
      multiple: true,
      pairsWith: 'oc',
      autoRenameTemplate: 'Remision {pairedBaseName}',
    })
  })
})
