import { describe, expect, it } from 'vitest'

import {
  buildCriticalNotice,
  buildProgressSummary,
  buildToolChips,
  buildZipStatusLine,
  MAX_MISSING_NAMES,
  type ToolChipInput,
} from '@/services/uiSummary'
import type { ChecklistProgress, SlotProgress } from '@/types/checklist'

function slot(
  key: string,
  label: string,
  ready: boolean,
  required = true,
): SlotProgress {
  return {
    key,
    label,
    required,
    multiple: false,
    count: ready ? 1 : 0,
    assignedCount: ready ? 1 : 0,
    manualCount: 0,
    ready,
  }
}

function progress(slots: SlotProgress[]): ChecklistProgress {
  const ready = slots.filter((item) => item.ready).length
  const requiredSlots = slots.filter((item) => item.required)
  return {
    total: slots.length,
    ready,
    requiredTotal: requiredSlots.length,
    requiredReady: requiredSlots.filter((item) => item.ready).length,
    percent: slots.length === 0 ? 100 : Math.round((ready / slots.length) * 100),
    complete: slots.length > 0 && ready === slots.length,
    pending: slots.filter((item) => !item.ready),
    slots,
  }
}

function chipInput(overrides: Partial<ToolChipInput> = {}): ToolChipInput {
  return {
    hasSatHelper: false,
    usesPairing: false,
    cfdiMissing: false,
    zipBlockers: 0,
    zipWarnings: 0,
    toCount: 1,
    ccCount: 1,
    readyDocuments: 4,
    totalDocuments: 4,
    ...overrides,
  }
}

describe('buildProgressSummary', () => {
  it('resume documentos listos y tamaño en una línea', () => {
    const summary = buildProgressSummary(
      progress([
        slot('factura', 'Factura', true),
        slot('xml', 'XML de la factura', true),
        slot('oc', 'Orden de compra', true),
        slot('remision', 'Remisión', false),
      ]),
      2.3 * 1024 * 1024,
    )

    expect(summary.label).toBe('3 de 4 documentos · 2.3 MB')
    expect(summary.missingLabel).toBe('Falta: Remisión')
    expect(summary.missingLabels).toEqual(['Remisión'])
  })

  it('usa singular cuando el perfil tiene un solo documento', () => {
    const summary = buildProgressSummary(
      progress([slot('factura', 'Factura', true)]),
      0,
    )

    expect(summary.label).toBe('1 de 1 documento · 0 B')
    expect(summary.missingLabel).toBeNull()
  })

  it('muestra como máximo dos nombres y resume el resto con +N', () => {
    const missing = [
      'Remisión',
      'Orden de compra',
      'Constancia',
      'Cotización',
    ]
    const summary = buildProgressSummary(
      progress([
        slot('factura', 'Factura', true),
        ...missing.map((label, index) =>
          slot(`doc-${index}`, label, false),
        ),
      ]),
      1024,
    )

    expect(MAX_MISSING_NAMES).toBe(2)
    expect(summary.missingLabel).toBe(
      'Faltan: Remisión, Orden de compra +2',
    )
    expect(summary.missingLabels).toEqual(missing)
  })

  it('no cuenta los opcionales faltantes', () => {
    const summary = buildProgressSummary(
      progress([
        slot('factura', 'Factura', true),
        slot('opcional', 'Cotización', false, false),
      ]),
      0,
    )

    expect(summary.missingLabel).toBeNull()
  })

  it('tolera que todavía no haya avance calculado', () => {
    const summary = buildProgressSummary(null, 3 * 1024)

    expect(summary.label).toBe('3 KB')
    expect(summary.missingLabel).toBeNull()
  })
})

describe('buildToolChips', () => {
  it('muestra Datos del XML sin SAT y sin chip Emparejar por defecto', () => {
    const chips = buildToolChips(chipInput())

    expect(chips.map((chip) => chip.id)).toEqual([
      'email',
      'xml',
      'zip',
      'documents',
    ])
    expect(chips[0]).toMatchObject({
      label: 'Correo',
      hint: 'Para 1 · CC 1',
    })
  })

  it('usa un solo chip XML y SAT para perfiles con showSatHelper', () => {
    const chips = buildToolChips(chipInput({ hasSatHelper: true }))
    const ids = chips.map((chip) => chip.id)

    expect(ids).toContain('xml-sat')
    expect(ids).not.toContain('xml')
    expect(ids.filter((id) => id === 'xml-sat')).toHaveLength(1)
  })

  it('agrega Emparejar solo cuando el perfil lo usa', () => {
    const without = buildToolChips(chipInput())
    const withPairing = buildToolChips(chipInput({ usesPairing: true }))

    expect(without.some((chip) => chip.id === 'pairing')).toBe(false)
    expect(withPairing.some((chip) => chip.id === 'pairing')).toBe(true)
  })

  it('marca el chip del XML cuando falta cargarlo', () => {
    const chips = buildToolChips(chipInput({ cfdiMissing: true }))
    const xml = chips.find((chip) => chip.id === 'xml')

    expect(xml).toMatchObject({
      badge: 'info',
      hint: 'Falta el XML',
      badgeLabel: 'Falta cargar el XML',
    })
  })

  it('prioriza la insignia roja de bloqueos sobre la ámbar de avisos', () => {
    const blocked = buildToolChips(
      chipInput({ zipBlockers: 2, zipWarnings: 3 }),
    ).find((chip) => chip.id === 'zip')

    expect(blocked?.badge).toBe('danger')
    expect(blocked?.badgeLabel).toBe('2 bloqueos')
  })

  it('usa insignia ámbar solo cuando hay advertencias', () => {
    const warned = buildToolChips(chipInput({ zipWarnings: 1 })).find(
      (chip) => chip.id === 'zip',
    )

    expect(warned?.badge).toBe('warning')
    expect(warned?.badgeLabel).toBe('1 advertencia')
  })
})

describe('buildCriticalNotice', () => {
  it('no muestra nada sin bloqueos', () => {
    expect(buildCriticalNotice([])).toBeNull()
  })

  it('usa el primer bloqueo y resume los demás', () => {
    expect(buildCriticalNotice(['No hay archivos incluidos.'])).toEqual({
      text: 'No hay archivos incluidos.',
      count: 1,
    })
    expect(
      buildCriticalNotice(['Nombres repetidos.', 'No hay archivos.']),
    ).toEqual({
      text: 'Nombres repetidos. (y 1 más)',
      count: 2,
    })
  })
})

describe('buildZipStatusLine', () => {
  const base = {
    progress: null,
    sizeLabel: null,
    message: null,
    error: null,
  }

  it('muestra el progreso mientras genera', () => {
    expect(
      buildZipStatusLine({
        ...base,
        status: 'generating',
        progress: 'Generando ZIP… 2 de 5',
      }),
    ).toEqual({ text: 'Generando ZIP… 2 de 5', tone: 'info' })
  })

  it('muestra el tamaño cuando está listo', () => {
    expect(
      buildZipStatusLine({
        ...base,
        status: 'ready',
        sizeLabel: '2.1 MB',
      }),
    ).toEqual({ text: 'ZIP listo · 2.1 MB', tone: 'info' })
  })

  it('avisa cuando quedó desactualizado', () => {
    expect(
      buildZipStatusLine({ ...base, status: 'stale' }),
    ).toEqual({
      text: 'Desactualizado · Vuelve a generarlo.',
      tone: 'warning',
    })
  })

  it('da prioridad al mensaje de descarga sobre el estado listo', () => {
    expect(
      buildZipStatusLine({
        ...base,
        status: 'ready',
        sizeLabel: '2.1 MB',
        message: 'ZIP descargado.',
      }),
    ).toEqual({ text: 'ZIP descargado.', tone: 'info' })
  })

  it('muestra el error de generación', () => {
    expect(
      buildZipStatusLine({
        ...base,
        status: 'error',
        error: 'No se pudo generar el ZIP.',
      }),
    ).toEqual({
      text: 'No se pudo generar el ZIP.',
      tone: 'error',
    })
  })

  it('invita a revisar el resumen sin ZIP', () => {
    expect(buildZipStatusLine({ ...base, status: 'idle' })).toEqual({
      text: 'Sin generar · Revisa el resumen.',
      tone: 'muted',
    })
  })
})
