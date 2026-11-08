import {
  INVALID_FILE_NAME_CHARACTERS,
  MAX_BASE_NAME_LENGTH,
  finalNameOf,
  sanitizeBaseName,
} from '@/services/naming'
import type { DocumentDefinition } from '@/types/client'
import type { WorkFileNameOrigin } from '@/types/workspace'

/**
 * Emparejamiento entre documentos (Hito 9).
 *
 * Servicio puro, sin Vue ni Pinia. El perfil define qué documento se empareja
 * con cuál (`pairsWith`) y cómo se deriva el nombre automático
 * (`autoRenameTemplate`). El caso actual es OSSA (remisiones → órdenes de
 * compra), pero nada aquí está atado a ese cliente.
 *
 * Reglas:
 * - El emparejamiento es permisivo: puede haber N órdenes y M remisiones con
 *   N ≠ M, o una orden con varias remisiones. Nunca bloquea; solo avisa.
 * - Solo se considera válido un emparejamiento si el archivo destino existe y
 *   está asignado al documento `pairsWith` del documento origen.
 * - El nombre automático se DERIVA; no se guarda como estado. La base original
 *   del archivo se conserva intacta mientras el nombre sea automático.
 */

/** Datos mínimos de un archivo para calcular emparejamientos. */
export interface PairingFileInput {
  id: string
  baseName: string
  nameExtension: string
  nameOrigin: WorkFileNameOrigin
  slotKey: string | null
  pairedWithFileId: string | null
  pairingOrder: number | null
  addedAt: number
}

/** Resultado del nombre automático para un archivo. */
export interface PairingFilePlan {
  id: string
  /** Nombre final ya resuelto (automático o base propia + extensión). */
  finalName: string
  /**
   * Base automática calculada a partir de la plantilla. Se calcula aunque el
   * nombre actual sea manual, para poder ofrecer «Usar nombre automático».
   */
  autoBaseName: string | null
  /** El sufijo `(2)`, `(3)`… se agregó porque la OC tiene varias remisiones. */
  autoSuffix: boolean
  /** La parte de la OC se acortó para respetar el límite de longitud. */
  truncated: boolean
  /** El emparejamiento apunta a un archivo inexistente o de otro slot. */
  invalidPairing: boolean
}

/** Una orden de compra con sus remisiones emparejadas. */
export interface PairingGroup {
  targetId: string
  targetName: string
  sourceIds: string[]
}

/** Emparejamiento de un par de documentos del perfil. */
export interface PairingSection {
  source: DocumentDefinition
  target: DocumentDefinition
  groups: PairingGroup[]
  unpairedSourceIds: string[]
  unpairedTargetIds: string[]
  sourceCount: number
  targetCount: number
  warnings: string[]
}

/** Plan completo de emparejamiento para el perfil activo. */
export interface PairingPlan {
  /** `false` cuando el perfil no declara ningún `pairsWith`. */
  enabled: boolean
  sections: PairingSection[]
  /** Planes de nombre por id de archivo (incluye archivos sin emparejar). */
  files: Record<string, PairingFilePlan>
  /** Avisos agregados de todas las secciones. */
  warnings: string[]
}

/** Par sugerido por «Emparejar por orden de carga». */
export interface PairByOrderPair {
  sourceId: string
  targetId: string
  targetSlotKey: string
}

export interface PairByOrderResult {
  pairs: PairByOrderPair[]
  unpairedSourceIds: string[]
  unpairedTargetIds: string[]
}

export interface PairValidation {
  ok: boolean
  error: string | null
}

interface AutoName {
  base: string
  truncated: boolean
}

interface SectionContext {
  source: DocumentDefinition
  target: DocumentDefinition
  sources: PairingFileInput[]
  targets: PairingFileInput[]
  validPairs: Map<string, PairingFileInput>
  groupIndex: Map<string, number>
  groups: PairingGroup[]
  unpairedSourceIds: string[]
  unpairedTargetIds: string[]
  invalidPairCount: number
}

const PAIRED_BASE_PLACEHOLDER = '{pairedBaseName}'
const FALLBACK_AUTO_BASE = 'archivo'

/** Perfiles con al menos un documento que declare `pairsWith`. */
export function hasPairingDocuments(
  documents: readonly DocumentDefinition[],
): boolean {
  return documents.some(
    (document) =>
      document.pairsWith !== undefined &&
      documents.some((candidate) => candidate.key === document.pairsWith),
  )
}

/** Quita caracteres inválidos y normaliza espacios en un nombre generado. */
function sanitizeGeneratedBaseName(value: string): string {
  let result = value
  for (const character of INVALID_FILE_NAME_CHARACTERS) {
    result = result.split(character).join('-')
  }

  let clean = ''
  for (const character of result) {
    const code = character.codePointAt(0) ?? 0
    if (code > 31 && code !== 127) {
      clean += character
    }
  }

  return sanitizeBaseName(clean)
}

/**
 * Aplica `autoRenameTemplate` con la base del archivo emparejado.
 *
 * Si el resultado excede `MAX_BASE_NAME_LENGTH`, recorta primero la parte de
 * la OC (conservando el prefijo de la plantilla y el sufijo) y avisa con
 * `truncated`.
 */
function renderAutoBase(
  template: string,
  pairedBaseName: string,
  groupSuffix: string,
): AutoName {
  const cleanTarget =
    sanitizeGeneratedBaseName(pairedBaseName) || FALLBACK_AUTO_BASE

  let prefix = template
  let trailer = ''
  const placeholderIndex = template.indexOf(PAIRED_BASE_PLACEHOLDER)
  if (placeholderIndex >= 0) {
    prefix = template.slice(0, placeholderIndex)
    trailer = template.slice(placeholderIndex + PAIRED_BASE_PLACEHOLDER.length)
  }

  const fixedLength = prefix.length + trailer.length + groupSuffix.length
  const maxTargetLength = Math.max(1, MAX_BASE_NAME_LENGTH - fixedLength)
  const clippedTarget =
    cleanTarget.length > maxTargetLength
      ? cleanTarget.slice(0, maxTargetLength).trimEnd()
      : cleanTarget

  let base = sanitizeGeneratedBaseName(
    `${prefix}${clippedTarget}${trailer}${groupSuffix}`,
  )
  let truncated = clippedTarget !== cleanTarget

  if (base.length > MAX_BASE_NAME_LENGTH) {
    base = sanitizeGeneratedBaseName(base.slice(0, MAX_BASE_NAME_LENGTH))
    truncated = true
  }

  return {
    base: base || FALLBACK_AUTO_BASE,
    truncated,
  }
}

function orderKey(file: PairingFileInput, index: number): number {
  return file.pairingOrder ?? Number.MAX_SAFE_INTEGER + index
}

function sortByPairingOrder(
  files: readonly PairingFileInput[],
  indexById: ReadonlyMap<string, number>,
): PairingFileInput[] {
  return [...files].sort((left, right) => {
    const leftIndex = indexById.get(left.id) ?? 0
    const rightIndex = indexById.get(right.id) ?? 0
    const byOrder = orderKey(left, leftIndex) - orderKey(right, rightIndex)
    if (byOrder !== 0) {
      return byOrder
    }
    if (left.addedAt !== right.addedAt) {
      return left.addedAt - right.addedAt
    }
    return leftIndex - rightIndex
  })
}

function sortByAddedOrder(
  files: readonly PairingFileInput[],
  indexById: ReadonlyMap<string, number>,
): PairingFileInput[] {
  return [...files].sort((left, right) => {
    if (left.addedAt !== right.addedAt) {
      return left.addedAt - right.addedAt
    }
    return (indexById.get(left.id) ?? 0) - (indexById.get(right.id) ?? 0)
  })
}

function documentKeysLabel(count: number): string {
  return count === 1 ? 'archivo' : 'archivos'
}

/**
 * Construye el plan de emparejamiento y los nombres finales.
 *
 * `files` puede ser el arreglo de `WorkFile` directamente: esta función solo
 * lee los campos que necesita.
 */
export function buildPairingPlan(
  files: readonly PairingFileInput[],
  documents: readonly DocumentDefinition[],
): PairingPlan {
  const fileById = new Map(files.map((file) => [file.id, file]))
  const indexById = new Map(files.map((file, index) => [file.id, index]))
  const documentsByKey = new Map(
    documents.map((document) => [document.key, document]),
  )

  const contexts: SectionContext[] = []

  for (const source of documents) {
    if (source.pairsWith === undefined) {
      continue
    }
    const target = documentsByKey.get(source.pairsWith)
    if (!target) {
      continue
    }

    const sources = files.filter((file) => file.slotKey === source.key)
    const targets = files.filter((file) => file.slotKey === target.key)
    const validPairs = new Map<string, PairingFileInput>()
    const byTarget = new Map<string, PairingFileInput[]>()
    let invalidPairCount = 0

    for (const file of sources) {
      const paired =
        file.pairedWithFileId === null
          ? null
          : (fileById.get(file.pairedWithFileId) ?? null)

      const isValid =
        paired !== null &&
        paired.id !== file.id &&
        paired.slotKey === target.key

      if (isValid && paired) {
        validPairs.set(file.id, paired)
        const group = byTarget.get(paired.id) ?? []
        group.push(file)
        byTarget.set(paired.id, group)
      } else if (file.pairedWithFileId !== null) {
        invalidPairCount += 1
      }
    }

    const groups: PairingGroup[] = []
    const groupIndex = new Map<string, number>()

    for (const targetFile of targets) {
      const group = byTarget.get(targetFile.id)
      if (!group || group.length === 0) {
        continue
      }
      const ordered = sortByPairingOrder(group, indexById)
      ordered.forEach((file, index) => {
        groupIndex.set(file.id, index)
      })
      groups.push({
        targetId: targetFile.id,
        targetName: finalNameOf(targetFile),
        sourceIds: ordered.map((file) => file.id),
      })
    }

    const referencedTargetIds = new Set(
      [...validPairs.values()].map((file) => file.id),
    )
    const unpairedSourceIds = sources
      .filter((file) => !validPairs.has(file.id))
      .map((file) => file.id)
    const unpairedTargetIds = targets
      .filter((file) => !referencedTargetIds.has(file.id))
      .map((file) => file.id)

    contexts.push({
      source,
      target,
      sources,
      targets,
      validPairs,
      groupIndex,
      groups,
      unpairedSourceIds,
      unpairedTargetIds,
      invalidPairCount,
    })
  }

  // Contexto de cada archivo origen, para resolver nombres automáticos.
  const contextBySourceId = new Map<
    string,
    { context: SectionContext; target: PairingFileInput }
  >()
  for (const context of contexts) {
    for (const [sourceId, target] of context.validPairs) {
      contextBySourceId.set(sourceId, { context, target })
    }
  }

  const autoMemo = new Map<string, AutoName | null>()
  const effectiveMemo = new Map<string, string>()

  function autoNameOf(
    file: PairingFileInput,
    visiting: Set<string>,
  ): AutoName | null {
    if (autoMemo.has(file.id)) {
      return autoMemo.get(file.id) ?? null
    }

    const entry = contextBySourceId.get(file.id)
    if (!entry || visiting.has(file.id)) {
      return null
    }

    visiting.add(file.id)
    const targetBase = effectiveBaseOf(entry.target, visiting)
    const index = entry.context.groupIndex.get(file.id) ?? 0
    const suffix = index > 0 ? ` (${index + 1})` : ''
    const template =
      entry.context.source.autoRenameTemplate ?? PAIRED_BASE_PLACEHOLDER

    const rendered = renderAutoBase(template, targetBase, suffix)
    visiting.delete(file.id)
    autoMemo.set(file.id, rendered)
    return rendered
  }

  function effectiveBaseOf(
    file: PairingFileInput,
    visiting: Set<string>,
  ): string {
    const cached = effectiveMemo.get(file.id)
    if (cached !== undefined) {
      return cached
    }

    if (file.nameOrigin === 'auto') {
      const auto = autoNameOf(file, visiting)
      if (auto) {
        effectiveMemo.set(file.id, auto.base)
        return auto.base
      }
    }

    effectiveMemo.set(file.id, file.baseName)
    return file.baseName
  }

  const filePlans: Record<string, PairingFilePlan> = {}
  const allValidPairIds = new Set(contextBySourceId.keys())

  for (const file of files) {
    const auto = autoNameOf(file, new Set())
    const useAuto = file.nameOrigin === 'auto' && auto !== null
    const base = useAuto ? auto.base : file.baseName
    const groupIndex = contexts
      .map((context) => context.groupIndex.get(file.id))
      .find((index) => index !== undefined)

    filePlans[file.id] = {
      id: file.id,
      finalName: `${base}${file.nameExtension}`,
      autoBaseName: auto?.base ?? null,
      autoSuffix: useAuto && groupIndex !== undefined && groupIndex > 0,
      truncated: useAuto ? (auto?.truncated ?? false) : false,
      invalidPairing:
        file.pairedWithFileId !== null && !allValidPairIds.has(file.id),
    }
  }

  const sections: PairingSection[] = contexts.map((context) => {
    const warnings: string[] = []

    if (context.sources.length !== context.targets.length) {
      warnings.push(
        `«${context.target.label}»: ${context.targets.length} ${documentKeysLabel(
          context.targets.length,
        )}; «${context.source.label}»: ${context.sources.length} ${documentKeysLabel(
          context.sources.length,
        )}. El emparejamiento es manual; puedes continuar.`,
      )
    }

    if (context.unpairedSourceIds.length > 0) {
      warnings.push(
        `Hay ${context.unpairedSourceIds.length} en «${context.source.label}» sin emparejar.`,
      )
    }

    if (context.unpairedTargetIds.length > 0) {
      warnings.push(
        `Hay ${context.unpairedTargetIds.length} en «${context.target.label}» sin pareja.`,
      )
    }

    if (context.invalidPairCount > 0) {
      warnings.push(
        `Hay ${context.invalidPairCount} emparejamiento(s) que apuntan fuera de «${context.target.label}»; se ignoraron.`,
      )
    }

    let truncatedCount = 0
    for (const group of context.groups) {
      const targetPlan = filePlans[group.targetId]
      group.targetName = targetPlan?.finalName ?? group.targetName
      if (group.sourceIds.length > 1) {
        warnings.push(
          `«${context.target.label}» «${group.targetName}» tiene ${group.sourceIds.length} archivos emparejados; se agregaron sufijos (2), (3)… para evitar nombres repetidos.`,
        )
      }
      for (const sourceId of group.sourceIds) {
        if (filePlans[sourceId]?.truncated) {
          truncatedCount += 1
        }
      }
    }

    if (truncatedCount > 0) {
      warnings.push(
        `Se acortó el nombre automático de ${truncatedCount} ${documentKeysLabel(
          truncatedCount,
        )} para respetar el límite de ${MAX_BASE_NAME_LENGTH} caracteres.`,
      )
    }

    return {
      source: context.source,
      target: context.target,
      groups: context.groups.map((group) => ({ ...group })),
      unpairedSourceIds: context.unpairedSourceIds,
      unpairedTargetIds: context.unpairedTargetIds,
      sourceCount: context.sources.length,
      targetCount: context.targets.length,
      warnings,
    }
  })

  return {
    enabled: sections.length > 0,
    sections,
    files: filePlans,
    warnings: sections.flatMap((section) => section.warnings),
  }
}

/**
 * Valida si un archivo origen puede emparejarse con un archivo destino.
 *
 * Solo se admite cuando el origen pertenece a un documento con `pairsWith` y
 * el destino está asignado exactamente a ese documento.
 */
export function canPairWith(
  source: Pick<PairingFileInput, 'id' | 'slotKey'>,
  target: Pick<PairingFileInput, 'id' | 'slotKey'>,
  documents: readonly DocumentDefinition[],
): PairValidation {
  const sourceDocument = documents.find(
    (document) => document.key === source.slotKey,
  )
  if (!sourceDocument?.pairsWith) {
    return {
      ok: false,
      error: 'Este archivo no pertenece a un documento que se pueda emparejar.',
    }
  }

  const targetDocument = documents.find(
    (document) => document.key === sourceDocument.pairsWith,
  )
  if (!targetDocument) {
    return {
      ok: false,
      error: 'El documento con el que se empareja no existe en este perfil.',
    }
  }

  if (source.id === target.id) {
    return {
      ok: false,
      error: 'Un archivo no puede emparejarse consigo mismo.',
    }
  }

  if (target.slotKey !== sourceDocument.pairsWith) {
    return {
      ok: false,
      error: `Solo puedes emparejar con archivos asignados a «${targetDocument.label}».`,
    }
  }

  return { ok: true, error: null }
}

/**
 * Calcula qué emparejamientos haría «Emparejar por orden de carga».
 *
 * Solo empareja archivos sin pareja con destinos sin pareja, en el orden en
 * que se agregaron. Nunca sobrescribe un emparejamiento existente.
 */
export function planPairByOrder(
  files: readonly PairingFileInput[],
  documents: readonly DocumentDefinition[],
): PairByOrderResult {
  const fileById = new Map(files.map((file) => [file.id, file]))
  const indexById = new Map(files.map((file, index) => [file.id, index]))
  const documentsByKey = new Map(
    documents.map((document) => [document.key, document]),
  )

  const pairs: PairByOrderPair[] = []
  const unpairedSourceIds: string[] = []
  const unpairedTargetIds: string[] = []

  for (const sourceDocument of documents) {
    if (sourceDocument.pairsWith === undefined) {
      continue
    }
    const targetDocument = documentsByKey.get(sourceDocument.pairsWith)
    if (!targetDocument) {
      continue
    }

    const sources = sortByAddedOrder(
      files.filter((file) => file.slotKey === sourceDocument.key),
      indexById,
    )
    const targets = sortByAddedOrder(
      files.filter((file) => file.slotKey === targetDocument.key),
      indexById,
    )

    const referencedTargetIds = new Set<string>()
    const availableSources: PairingFileInput[] = []

    for (const source of sources) {
      const paired =
        source.pairedWithFileId === null
          ? null
          : (fileById.get(source.pairedWithFileId) ?? null)
      const isValid =
        paired !== null &&
        paired.id !== source.id &&
        paired.slotKey === targetDocument.key
      if (isValid && paired) {
        referencedTargetIds.add(paired.id)
      } else {
        availableSources.push(source)
      }
    }

    const availableTargets = targets.filter(
      (target) => !referencedTargetIds.has(target.id),
    )

    const count = Math.min(availableSources.length, availableTargets.length)
    for (let index = 0; index < count; index += 1) {
      const source = availableSources[index]
      const target = availableTargets[index]
      if (!source || !target) {
        continue
      }
      pairs.push({
        sourceId: source.id,
        targetId: target.id,
        targetSlotKey: targetDocument.key,
      })
    }

    unpairedSourceIds.push(
      ...availableSources.slice(count).map((file) => file.id),
    )
    unpairedTargetIds.push(
      ...availableTargets.slice(count).map((file) => file.id),
    )
  }

  return { pairs, unpairedSourceIds, unpairedTargetIds }
}
