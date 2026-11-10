import rawConfig from '@/data/clients.json'
import type { ClientConfig, ClientDefaults, ClientsConfig, ResolvedClient } from '@/types/client'

import { parseClientsConfig } from './validation'

/** Aplica la herencia de `defaults` a un perfil. */
export function resolveClient(
  client: ClientConfig,
  defaults: ClientDefaults,
): ResolvedClient {
  return {
    ...client,
    documents: client.documents.map((document) => ({
      ...document,
      matchCfdiUuid: document.matchCfdiUuid === true,
    })),
    cc: client.cc ?? defaults.cc,
    subjectTemplate: client.subjectTemplate ?? defaults.subjectTemplate,
    body: client.body ?? defaults.body,
    zipNameTemplate: client.zipNameTemplate ?? defaults.zipNameTemplate,
    showSatHelper: client.showSatHelper ?? false,
  }
}

export interface LoadedClients {
  config: ClientsConfig
  clients: ResolvedClient[]
}

export type LoadClientsResult =
  | { ok: true; data: LoadedClients; warnings: string[] }
  | { ok: false; errors: string[]; warnings: string[] }

/**
 * Carga `clients.json` (o un objeto de prueba) y devuelve los perfiles con la
 * herencia ya resuelta. Nunca lanza: los errores se devuelven para mostrarlos.
 */
export function loadClientsConfig(raw: unknown = rawConfig): LoadClientsResult {
  const result = parseClientsConfig(raw)

  if (!result.ok) {
    return { ok: false, errors: result.errors, warnings: result.warnings }
  }

  return {
    ok: true,
    data: {
      config: result.config,
      clients: result.config.clients.map((client) =>
        resolveClient(client, result.config.defaults),
      ),
    },
    warnings: result.warnings,
  }
}
