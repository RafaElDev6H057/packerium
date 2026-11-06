import { describe, expect, it } from 'vitest'

import { loadClientsConfig } from './clients'

/** Configuración ficticia para probar la herencia de `defaults`. */
function createConfig(): unknown {
  return {
    version: 1,
    defaults: {
      cc: ['cc@example.com'],
      subjectTemplate: 'BARLET - {uuidSuffix}',
      body: '',
      zipNameTemplate: '{uuidSuffix}',
    },
    renameSuggestions: ['REMISION'],
    satVerifyUrl: 'https://example.com/sat',
    clients: [
      {
        id: 'heredado',
        name: 'Heredado',
        to: ['para@example.com'],
        documents: [{ key: 'factura', label: 'Factura' }],
      },
      {
        id: 'propio',
        name: 'Propio',
        to: [],
        cc: ['otro@example.com'],
        subjectTemplate: 'Asunto {clientName}',
        body: 'Hola',
        zipNameTemplate: 'paquete',
        showSatHelper: true,
        documents: [{ key: 'factura', label: 'Factura' }],
      },
    ],
  }
}

function load() {
  const result = loadClientsConfig(createConfig())
  if (!result.ok) {
    throw new Error(result.errors.join('\n'))
  }
  return result
}

describe('herencia de defaults del cliente', () => {
  it('aplica defaults cuando el cliente omite cc, asunto, cuerpo y nombre del ZIP', () => {
    const result = load()
    const client = result.data.clients.find((item) => item.id === 'heredado')

    expect(client).toMatchObject({
      cc: ['cc@example.com'],
      subjectTemplate: 'BARLET - {uuidSuffix}',
      body: '',
      zipNameTemplate: '{uuidSuffix}',
      showSatHelper: false,
    })
  })

  it('respeta los valores propios del cliente por encima de defaults', () => {
    const result = load()
    const client = result.data.clients.find((item) => item.id === 'propio')

    expect(client).toMatchObject({
      cc: ['otro@example.com'],
      subjectTemplate: 'Asunto {clientName}',
      body: 'Hola',
      zipNameTemplate: 'paquete',
      showSatHelper: true,
    })
  })

  it('conserva "to" vacío para que la interfaz muestre el aviso correspondiente', () => {
    const result = load()
    const client = result.data.clients.find((item) => item.id === 'propio')

    expect(client?.to).toEqual([])
    expect(result.warnings.join(' ')).toContain('destinatarios')
  })
})
