import { describe, expect, it } from 'vitest'

import { MAX_BASE_NAME_LENGTH } from '@/services/naming'
import type { DocumentDefinition } from '@/types/client'

import {
  buildPairingPlan,
  canPairWith,
  hasPairingDocuments,
  planPairByOrder,
  type PairingFileInput,
} from './pairing'

const OC_DOCUMENT: DocumentDefinition = {
  key: 'oc',
  label: 'Órdenes de compra',
  kind: 'other',
  required: true,
  multiple: true,
  isCfdiSource: false,
}

const REMISION_DOCUMENT: DocumentDefinition = {
  key: 'remision',
  label: 'Remisiones',
  kind: 'other',
  required: true,
  multiple: true,
  isCfdiSource: false,
  pairsWith: 'oc',
  autoRenameTemplate: 'Remision {pairedBaseName}',
}

const DOCUMENTS = [OC_DOCUMENT, REMISION_DOCUMENT]

function file(
  id: string,
  overrides: Partial<PairingFileInput> = {},
): PairingFileInput {
  return {
    id,
    baseName: 'archivo',
    nameExtension: '.pdf',
    nameOrigin: 'original',
    slotKey: null,
    pairedWithFileId: null,
    pairingOrder: null,
    addedAt: 0,
    ...overrides,
  }
}

function oc(id: string, baseName = 'OC-123', addedAt = 0): PairingFileInput {
  return file(id, { baseName, slotKey: 'oc', addedAt })
}

function remision(
  id: string,
  overrides: Partial<PairingFileInput> = {},
): PairingFileInput {
  return file(id, {
    baseName: 'remision',
    slotKey: 'remision',
    addedAt: 1,
    ...overrides,
  })
}

describe('buildPairingPlan', () => {
  it('deriva «Remision {base de la OC}» conservando la extensión propia', () => {
    const plan = buildPairingPlan(
      [
        oc('oc-1', 'OC-123'),
        remision('rem-1', {
          nameOrigin: 'auto',
          pairedWithFileId: 'oc-1',
          pairingOrder: 1,
        }),
      ],
      DOCUMENTS,
    )

    expect(plan.enabled).toBe(true)
    expect(plan.files['rem-1']?.finalName).toBe('Remision OC-123.pdf')
    expect(plan.files['rem-1']?.autoBaseName).toBe('Remision OC-123')
    expect(plan.files['rem-1']?.autoSuffix).toBe(false)
    expect(plan.sections[0]?.groups).toEqual([
      {
        targetId: 'oc-1',
        targetName: 'OC-123.pdf',
        sourceIds: ['rem-1'],
      },
    ])
  })

  it('propaga el cambio de nombre de la OC a las remisiones emparejadas', () => {
    const plan = buildPairingPlan(
      [
        oc('oc-1', 'OC-999'),
        remision('rem-1', {
          nameOrigin: 'auto',
          pairedWithFileId: 'oc-1',
          pairingOrder: 1,
        }),
      ],
      DOCUMENTS,
    )

    expect(plan.files['rem-1']?.finalName).toBe('Remision OC-999.pdf')
  })

  it('agrega sufijos (2) y (3) y los recalcula al desemparejar', () => {
    const files = [
      oc('oc-1', 'OC-123'),
      remision('rem-1', {
        nameOrigin: 'auto',
        pairedWithFileId: 'oc-1',
        pairingOrder: 1,
      }),
      remision('rem-2', {
        nameOrigin: 'auto',
        pairedWithFileId: 'oc-1',
        pairingOrder: 2,
      }),
      remision('rem-3', {
        nameOrigin: 'auto',
        pairedWithFileId: 'oc-1',
        pairingOrder: 3,
      }),
    ]

    const plan = buildPairingPlan(files, DOCUMENTS)
    expect(plan.files['rem-1']?.finalName).toBe('Remision OC-123.pdf')
    expect(plan.files['rem-2']?.finalName).toBe('Remision OC-123 (2).pdf')
    expect(plan.files['rem-3']?.finalName).toBe('Remision OC-123 (3).pdf')
    expect(plan.files['rem-2']?.autoSuffix).toBe(true)
    expect(
      plan.warnings.some((warning) => warning.includes('sufijos (2), (3)')),
    ).toBe(true)

    // Al quitar la segunda, la tercera baja a (2).
    const recalculated = buildPairingPlan(
      files.filter((entry) => entry.id !== 'rem-2'),
      DOCUMENTS,
    )
    expect(recalculated.files['rem-3']?.finalName).toBe(
      'Remision OC-123 (2).pdf',
    )
  })

  it('usa la extensión final de una remisión convertida a PDF', () => {
    const plan = buildPairingPlan(
      [
        oc('oc-1', 'OC-123'),
        remision('rem-1', {
          baseName: 'remision',
          nameExtension: '.pdf',
          nameOrigin: 'auto',
          pairedWithFileId: 'oc-1',
          pairingOrder: 1,
        }),
      ],
      DOCUMENTS,
    )

    expect(plan.files['rem-1']?.finalName).toBe('Remision OC-123.pdf')
    expect(plan.files['rem-1']?.finalName?.endsWith('.jpg')).toBe(false)
  })

  it('deja de seguir a la OC tras una edición manual y permite volver', () => {
    const manual = buildPairingPlan(
      [
        oc('oc-1', 'OC-123'),
        remision('rem-1', {
          baseName: 'FIRMA REM',
          nameOrigin: 'manual',
          pairedWithFileId: 'oc-1',
          pairingOrder: 1,
        }),
      ],
      DOCUMENTS,
    )

    expect(manual.files['rem-1']?.finalName).toBe('FIRMA REM.pdf')
    expect(manual.files['rem-1']?.autoBaseName).toBe('Remision OC-123')
    expect(manual.sections[0]?.groups[0]?.sourceIds).toEqual(['rem-1'])

    const automatic = buildPairingPlan(
      [
        oc('oc-1', 'OC-123'),
        remision('rem-1', {
          baseName: 'FIRMA REM',
          nameOrigin: 'auto',
          pairedWithFileId: 'oc-1',
          pairingOrder: 1,
        }),
      ],
      DOCUMENTS,
    )
    expect(automatic.files['rem-1']?.finalName).toBe('Remision OC-123.pdf')
  })

  it('restaurar el nombre original conserva la pareja pero no el nombre automático', () => {
    const plan = buildPairingPlan(
      [
        oc('oc-1', 'OC-123'),
        remision('rem-1', {
          baseName: 'remision',
          nameOrigin: 'original',
          pairedWithFileId: 'oc-1',
          pairingOrder: 1,
        }),
      ],
      DOCUMENTS,
    )

    expect(plan.files['rem-1']?.finalName).toBe('remision.pdf')
    expect(plan.files['rem-1']?.autoBaseName).toBe('Remision OC-123')
  })

  it('ignora emparejamientos con archivos que no están en el slot destino', () => {
    const files = [
      oc('oc-1', 'OC-123'),
      file('factura-1', { baseName: 'Factura', slotKey: 'factura' }),
      remision('rem-1', {
        nameOrigin: 'auto',
        pairedWithFileId: 'factura-1',
        pairingOrder: 1,
      }),
    ]

    const plan = buildPairingPlan(files, DOCUMENTS)

    expect(plan.files['rem-1']?.invalidPairing).toBe(true)
    expect(plan.files['rem-1']?.finalName).toBe('remision.pdf')
    expect(plan.sections[0]?.unpairedSourceIds).toEqual(['rem-1'])
  })

  it('trunca la parte de la OC cuando el nombre excede el límite', () => {
    const longBase = 'X'.repeat(MAX_BASE_NAME_LENGTH + 20)
    const plan = buildPairingPlan(
      [
        oc('oc-1', longBase),
        remision('rem-1', {
          nameOrigin: 'auto',
          pairedWithFileId: 'oc-1',
          pairingOrder: 1,
        }),
      ],
      DOCUMENTS,
    )

    const autoBase = plan.files['rem-1']?.autoBaseName ?? ''
    expect(autoBase.length).toBeLessThanOrEqual(MAX_BASE_NAME_LENGTH)
    expect(autoBase.startsWith('Remision X')).toBe(true)
    expect(plan.files['rem-1']?.truncated).toBe(true)
    expect(
      plan.warnings.some((warning) => warning.includes('Se acortó el nombre')),
    ).toBe(true)
  })

  it('avisa por conteos distintos y lista archivos sin pareja', () => {
    const files = [
      ...Array.from({ length: 8 }, (_, index) =>
        oc(`oc-${index + 1}`, `OC-${index + 1}`, index),
      ),
      ...Array.from({ length: 7 }, (_, index) =>
        remision(`rem-${index + 1}`, { addedAt: 100 + index }),
      ),
    ]

    const plan = buildPairingPlan(files, DOCUMENTS)
    const section = plan.sections[0]

    expect(section?.targetCount).toBe(8)
    expect(section?.sourceCount).toBe(7)
    expect(section?.unpairedSourceIds).toHaveLength(7)
    expect(section?.unpairedTargetIds).toHaveLength(8)
    expect(
      section?.warnings.some(
        (warning) =>
          warning.includes('Órdenes de compra') &&
          warning.includes('8') &&
          warning.includes('Remisiones') &&
          warning.includes('7'),
      ),
    ).toBe(true)
  })

  it('un perfil sin pairsWith no cambia los nombres ni genera avisos', () => {
    const documents: DocumentDefinition[] = [
      {
        key: 'factura',
        label: 'Factura',
        kind: 'pdf',
        required: true,
        multiple: false,
        isCfdiSource: false,
      },
    ]
    const plan = buildPairingPlan(
      [
        file('factura-1', {
          baseName: 'factura',
          nameExtension: '.pdf',
          slotKey: 'factura',
        }),
      ],
      documents,
    )

    expect(hasPairingDocuments(documents)).toBe(false)
    expect(plan.enabled).toBe(false)
    expect(plan.sections).toEqual([])
    expect(plan.warnings).toEqual([])
    expect(plan.files['factura-1']?.finalName).toBe('factura.pdf')
  })
})

describe('canPairWith', () => {
  it('solo acepta archivos asignados al documento pairsWith', () => {
    const source = remision('rem-1')
    const target = oc('oc-1')

    expect(canPairWith(source, target, DOCUMENTS)).toEqual({
      ok: true,
      error: null,
    })

    const wrong = file('factura-1', { slotKey: 'factura' })
    const result = canPairWith(source, wrong, DOCUMENTS)
    expect(result.ok).toBe(false)
    expect(result.error).toContain('Órdenes de compra')
  })

  it('rechaza emparejar un archivo consigo mismo o fuera de un documento emparejable', () => {
    const source = remision('rem-1')
    expect(canPairWith(source, source, DOCUMENTS).ok).toBe(false)

    const plain = file('factura-1', { slotKey: 'factura' })
    const result = canPairWith(plain, oc('oc-1'), DOCUMENTS)
    expect(result.ok).toBe(false)
  })
})

describe('planPairByOrder', () => {
  it('empareja solo los que no tienen pareja y no sobrescribe existentes', () => {
    const files = [
      oc('oc-1', 'OC-1', 0),
      oc('oc-2', 'OC-2', 1),
      oc('oc-3', 'OC-3', 2),
      remision('rem-1', {
        pairedWithFileId: 'oc-2',
        pairingOrder: 1,
        addedAt: 10,
      }),
      remision('rem-2', { addedAt: 11 }),
      remision('rem-3', { addedAt: 12 }),
    ]

    const result = planPairByOrder(files, DOCUMENTS)

    expect(result.pairs).toEqual([
      { sourceId: 'rem-2', targetId: 'oc-1', targetSlotKey: 'oc' },
      { sourceId: 'rem-3', targetId: 'oc-3', targetSlotKey: 'oc' },
    ])
    expect(result.pairs.some((pair) => pair.sourceId === 'rem-1')).toBe(false)
    expect(result.unpairedSourceIds).toEqual([])
    expect(result.unpairedTargetIds).toEqual([])
  })

  it('deja sin pareja lo que sobra cuando hay más remisiones que OCs', () => {
    const files = [
      oc('oc-1', 'OC-1', 0),
      remision('rem-1', { addedAt: 10 }),
      remision('rem-2', { addedAt: 11 }),
    ]

    const result = planPairByOrder(files, DOCUMENTS)

    expect(result.pairs).toHaveLength(1)
    expect(result.unpairedSourceIds).toEqual(['rem-2'])
    expect(result.unpairedTargetIds).toEqual([])
  })
})
