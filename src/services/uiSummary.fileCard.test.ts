import { describe, expect, it } from 'vitest'

import {
  buildFileBadges,
  buildPairingNameNote,
  type FileBadgeInput,
  type PairingNameNoteInput,
} from '@/services/uiSummary'

/**
 * Fixtures ficticios de la tarjeta compacta (Hito 12B).
 *
 * No se usan documentos fiscales ni correos reales: son datos inventados para
 * comprobar qué insignias y notas cortas muestra la interfaz.
 */

function badgeInput(overrides: Partial<FileBadgeInput> = {}): FileBadgeInput {
  return {
    assigned: true,
    converted: false,
    hasNameCollision: false,
    autoName: false,
    autoSuffix: false,
    isHeic: false,
    included: true,
    ...overrides,
  }
}

function noteInput(
  overrides: Partial<PairingNameNoteInput> = {},
): PairingNameNoteInput {
  return {
    paired: false,
    isAuto: false,
    invalidPairing: false,
    nameOrigin: 'original',
    targetLabel: 'Órdenes de compra',
    ...overrides,
  }
}

describe('buildFileBadges', () => {
  it('no muestra insignias para un archivo asignado, incluido y sin avisos', () => {
    expect(buildFileBadges(badgeInput())).toEqual([])
  })

  it('marca «Sin asignar» cuando el archivo no tiene documento', () => {
    expect(buildFileBadges(badgeInput({ assigned: false }))).toEqual([
      { id: 'unassigned', label: 'Sin asignar', tone: 'pending' },
    ])
  })

  it('marca un nombre repetido y conserva el tono de advertencia', () => {
    const badges = buildFileBadges(
      badgeInput({ hasNameCollision: true }),
    )

    expect(badges).toEqual([
      { id: 'collision', label: 'Nombre repetido', tone: 'warning' },
    ])
  })

  it('avisa que un HEIC no tiene vista previa', () => {
    const badges = buildFileBadges(badgeInput({ isHeic: true }))

    expect(badges).toEqual([
      {
        id: 'heic',
        label: 'HEIC: sin vista previa',
        tone: 'warning',
      },
    ])
  })

  it('marca un PDF convertido', () => {
    const badges = buildFileBadges(badgeInput({ converted: true }))

    expect(badges).toEqual([
      { id: 'converted', label: 'Convertido a PDF', tone: 'ready' },
    ])
  })

  it('marca la asignación automática con la insignia «Auto»', () => {
    const badges = buildFileBadges(badgeInput({ autoAssigned: true }))

    expect(badges).toEqual([
      { id: 'auto-assigned', label: 'Auto', tone: 'info' },
    ])
  })

  it('distingue el nombre automático simple del que lleva sufijo', () => {
    const simple = buildFileBadges(badgeInput({ autoName: true }))
    const suffixed = buildFileBadges(
      badgeInput({ autoName: true, autoSuffix: true }),
    )

    expect(simple).toEqual([
      { id: 'auto-name', label: 'Nombre automático', tone: 'info' },
    ])
    expect(suffixed).toEqual([
      { id: 'auto-name', label: 'Nombre automático (2)', tone: 'info' },
    ])
  })

  it('avisa cuando el archivo queda fuera del ZIP', () => {
    const badges = buildFileBadges(badgeInput({ included: false }))

    expect(badges).toEqual([
      { id: 'excluded', label: 'Fuera del ZIP', tone: 'pending' },
    ])
  })

  it('resume varios estados en una sola línea de insignias', () => {
    const badges = buildFileBadges(
      badgeInput({
        assigned: false,
        converted: true,
        hasNameCollision: true,
        autoName: true,
        autoSuffix: true,
        isHeic: true,
        included: false,
      }),
    )

    expect(badges.map((badge) => badge.id)).toEqual([
      'unassigned',
      'collision',
      'heic',
      'converted',
      'auto-name',
      'excluded',
    ])
  })
})

describe('buildPairingNameNote', () => {
  it('no muestra nota sin pareja', () => {
    expect(buildPairingNameNote(noteInput())).toBeNull()
  })

  it('explica cuando el nombre sigue automáticamente a la pareja', () => {
    expect(
      buildPairingNameNote(
        noteInput({ paired: true, isAuto: true, nameOrigin: 'auto' }),
      ),
    ).toBe('Nombre automático según «Órdenes de compra».')
  })

  it('explica cuando el nombre se editó a mano', () => {
    expect(
      buildPairingNameNote(
        noteInput({ paired: true, nameOrigin: 'manual' }),
      ),
    ).toBe('Nombre manual; no sigue a «Órdenes de compra».')
  })

  it('explica cuando el nombre se restauró al original', () => {
    expect(
      buildPairingNameNote(
        noteInput({ paired: true, nameOrigin: 'original' }),
      ),
    ).toBe('Nombre restaurado; no sigue a «Órdenes de compra».')
  })

  it('avisa cuando la pareja guardada ya no está disponible', () => {
    expect(
      buildPairingNameNote(
        noteInput({ paired: true, invalidPairing: true }),
      ),
    ).toBe('La pareja guardada ya no está disponible.')
  })
})
