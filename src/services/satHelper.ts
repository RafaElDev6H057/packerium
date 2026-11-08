import type { ResolvedClient } from '@/types/client'
import type { CfdiData } from '@/types/cfdi'
import type {
  SatHelperConfig,
  SatHelperField,
  SatHelperState,
} from '@/types/satHelper'

/**
 * Ayuda para la consulta de verificación del SAT (Hito 10).
 *
 * Servicio puro: no depende de Vue ni de Pinia. No automatiza el portal, no
 * resuelve el captcha y no prellena formularios; solo decide qué mostrar y qué
 * datos del XML se pueden copiar.
 */

export const EMPTY_CFDI_MESSAGE =
  'Carga y asigna el XML de la factura para ver los datos del SAT.'

const INVALID_URL_MESSAGE =
  'La URL del portal del SAT no es válida. Revisa satVerifyUrl en clients.json.'

const INSECURE_URL_MESSAGE =
  'La URL del portal del SAT debe usar https. Revisa satVerifyUrl en clients.json.'

const MISSING_URL_MESSAGE =
  'La configuración no tiene una URL del portal del SAT. Revisa satVerifyUrl en clients.json.'

/**
 * Busca el documento del checklist donde se sube el resultado del SAT.
 *
 * No depende de un cliente concreto: usa la clave `verificacion` o una
 * etiqueta que mencione «verificación». Si no lo encuentra, la guía usa un
 * texto genérico.
 */
function verificationDocumentLabel(
  client: ResolvedClient | null,
): string | null {
  const documents = client?.documents ?? []
  const match =
    documents.find((document) => document.key === 'verificacion') ??
    documents.find((document) => /verificaci[oó]n/i.test(document.label))

  return match?.label ?? null
}

/** Valida que la configuración apunte a una URL https utilizable. */
function resolvePortalUrl(config: SatHelperConfig | null): {
  url: string | null
  error: string | null
} {
  const raw = config?.satVerifyUrl?.trim() ?? ''

  if (raw === '') {
    return { url: null, error: MISSING_URL_MESSAGE }
  }

  try {
    const parsed = new URL(raw)
    if (parsed.protocol !== 'https:' || parsed.hostname === '') {
      return { url: null, error: INSECURE_URL_MESSAGE }
    }
    return { url: raw, error: null }
  } catch {
    return { url: null, error: INVALID_URL_MESSAGE }
  }
}

/** Campos copiables, con `null` cuando el XML no trae el dato. */
function buildFields(cfdi: CfdiData | null): SatHelperField[] {
  return [
    {
      key: 'uuid',
      label: 'Folio fiscal (UUID)',
      copyLabel: 'Copiar folio fiscal',
      value: cfdi?.uuid ?? null,
    },
    {
      key: 'rfcEmisor',
      label: 'RFC Emisor',
      copyLabel: 'Copiar RFC Emisor',
      value: cfdi?.rfcEmisor ?? null,
    },
    {
      key: 'rfcReceptor',
      label: 'RFC Receptor',
      copyLabel: 'Copiar RFC Receptor',
      value: cfdi?.rfcReceptor ?? null,
    },
  ]
}

/** Guía corta; no promete menús exactos porque varían según el teléfono. */
function buildSteps(targetLabel: string | null): string[] {
  const lastStep = targetLabel
    ? `Vuelve a la app, sube el PDF y asígnalo a «${targetLabel}».`
    : 'Vuelve a la app, sube el PDF y asígnalo al documento de verificación del checklist.'

  return [
    'Copia el folio fiscal y los RFC (o usa la pestaña «Consulta por archivo XML» del portal y selecciona el XML).',
    'Abre el portal del SAT, pega los datos, escribe el captcha y verifica.',
    'Guarda el resultado como PDF (en el navegador: menú → Imprimir / Compartir → Guardar como PDF). Es una sugerencia; los menús pueden variar según el teléfono.',
    lastStep,
  ]
}

/**
 * Calcula el estado de la ayuda del SAT.
 *
 * Es visible solo para perfiles con `showSatHelper`. Si la URL no es https
 * válida, devuelve `url: null` y un aviso para que la interfaz oculte el botón.
 */
export function buildSatHelperState(
  client: ResolvedClient | null,
  config: SatHelperConfig | null,
  cfdi: CfdiData | null,
): SatHelperState {
  const visible = client?.showSatHelper === true
  const { url, error } = resolvePortalUrl(config)
  const hasCfdi = cfdi !== null

  return {
    visible,
    url,
    urlError: error,
    fields: buildFields(cfdi),
    hasCfdi,
    emptyMessage: hasCfdi ? null : EMPTY_CFDI_MESSAGE,
    steps: buildSteps(verificationDocumentLabel(client)),
  }
}
