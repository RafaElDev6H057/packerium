import { describe, expect, it } from 'vitest'

import type { DocumentDefinition } from '@/types/client'

import {
  buildZipPlan,
  zipPlanSignature,
  type ZipPlanFile,
  type ZipPlanInput,
} from './zipPlan'

function document(
  overrides: Partial<DocumentDefinition> = {},
): DocumentDefinition {
  return {
    key: 'factura',
    label: 'Factura',
    kind: 'pdf',
    required: true,
    multiple: false,
    isCfdiSource: false,
    ...overrides,
  }
}

function file(overrides: Partial<ZipPlanFile> = {}): ZipPlanFile {
  return {
    id: 'file-1',
    name: 'factura.pdf',
    size: 100,
    slotKey: 'factura',
    included: true,
    lastModified: 1000,
    mimeType: 'application/pdf',
    kind: 'pdf',
    ...overrides,
  }
}

function input(overrides: Partial<ZipPlanInput> = {}): ZipPlanInput {
  return {
    files: [],
    documents: [document()],
    manualCounts: {},
    zipNameTemplate: '{uuidSuffix}',
    templateValues: { uuidSuffix: 'ZZZZZZ' },
    cfdiLoaded: true,
    to: ['cliente@ejemplo.com'],
    cc: ['copia@ejemplo.com'],
    subject: 'BARLET - ZZZZZZ',
    subjectUnresolved: [],
    ...overrides,
  }
}

describe('buildZipPlan', () => {
  it('incluye solo archivos marcados, suma tamaños y etiqueta el documento', () => {
    const plan = buildZipPlan(
      input({
        files: [
          file({ id: 'a', name: 'factura.pdf', size: 100 }),
          file({
            id: 'b',
            name: 'nota.pdf',
            size: 50,
            included: false,
            slotKey: null,
          }),
          file({
            id: 'c',
            name: 'remision.pdf',
            size: 25,
            slotKey: 'remision',
          }),
        ],
        documents: [
          document(),
          document({ key: 'remision', label: 'Remisión' }),
        ],
      }),
    )

    expect(plan.entries).toHaveLength(2)
    expect(plan.entries.map((entry) => entry.name)).toEqual([
      'factura.pdf',
      'remision.pdf',
    ])
    expect(plan.entries[0]?.documentLabel).toBe('Factura')
    expect(plan.entries[1]?.documentLabel).toBe('Remisión')
    expect(plan.totalSize).toBe(125)
    expect(plan.zipName).toBe('ZZZZZZ.zip')
    expect(plan.blockers).toEqual([])
  })

  it('usa paquete.zip y avisa cuando no hay XML', () => {
    const plan = buildZipPlan(
      input({
        files: [file()],
        cfdiLoaded: false,
        templateValues: {},
      }),
    )

    expect(plan.zipName).toBe('paquete.zip')
    expect(plan.warnings).toContain(
      'No hay XML cargado: el ZIP se llamará paquete.zip.',
    )
  })

  it('advierte faltantes, correo vacío, variables y tamaño grande sin bloquear', () => {
    const plan = buildZipPlan(
      input({
        files: [
          file({
            id: 'a',
            name: 'factura.pdf',
            size: 26 * 1024 * 1024,
          }),
        ],
        documents: [
          document(),
          document({ key: 'oc', label: 'Orden de compra' }),
          document({ key: 'remision', label: 'Remisión' }),
        ],
        to: [],
        cc: [],
        subject: 'BARLET - {uuidSuffix}',
        subjectUnresolved: ['uuidSuffix'],
      }),
    )

    expect(plan.blockers).toEqual([])
    expect(plan.warnings.some((warning) => warning.includes('Faltan documentos requeridos'))).toBe(true)
    expect(plan.warnings.some((warning) => warning.includes('Orden de compra'))).toBe(true)
    expect(plan.warnings).toContain('No hay destinatarios en Para.')
    expect(plan.warnings).toContain('No hay destinatarios en CC.')
    expect(
      plan.warnings.some((warning) =>
        warning.includes('El asunto tiene variables sin sustituir'),
      ),
    ).toBe(true)
    expect(
      plan.warnings.some((warning) => warning.includes('supera los 25 MB')),
    ).toBe(true)
  })

  it('agrega los avisos de emparejamiento sin bloquear', () => {
    const plan = buildZipPlan(
      input({
        files: [file()],
        pairingWarnings: [
          'Hay 1 en «Remisiones» sin emparejar.',
          'Hay 1 en «Órdenes de compra» sin pareja.',
        ],
      }),
    )

    expect(plan.blockers).toEqual([])
    expect(plan.warnings).toContain(
      'Hay 1 en «Remisiones» sin emparejar.',
    )
    expect(plan.warnings).toContain(
      'Hay 1 en «Órdenes de compra» sin pareja.',
    )
  })

  it('advierte un slot simple con más de un archivo incluido', () => {
    const plan = buildZipPlan(
      input({
        files: [
          file({ id: 'a', name: 'factura-1.pdf', size: 1 }),
          file({ id: 'b', name: 'factura-2.pdf', size: 1 }),
        ],
      }),
    )

    expect(
      plan.warnings.some((warning) =>
        warning.includes('es de un solo archivo, pero tiene 2 archivos'),
      ),
    ).toBe(true)
  })

  it('bloquea cuando no hay archivos incluidos', () => {
    const plan = buildZipPlan(
      input({
        files: [file({ included: false })],
      }),
    )

    expect(plan.entries).toEqual([])
    expect(plan.blockers).toContain('No hay archivos incluidos en el ZIP.')
  })

  it('bloquea por colisiones sin distinguir mayúsculas y las devuelve', () => {
    const plan = buildZipPlan(
      input({
        files: [
          file({ id: 'a', name: 'Remisión.pdf', size: 1 }),
          file({ id: 'b', name: 'remisión.PDF', size: 2 }),
        ],
      }),
    )

    expect(plan.collisions).toHaveLength(1)
    expect(plan.collisions[0]?.fileIds).toEqual(['a', 'b'])
    expect(plan.blockers).toHaveLength(1)
    expect(plan.blockers[0]).toContain('nombres de archivo repetidos')
  })

  it('excluye archivos sin asignar cuando se desmarcan', () => {
    const plan = buildZipPlan(
      input({
        files: [
          file({ id: 'a', name: 'factura.pdf', included: true }),
          file({
            id: 'b',
            name: 'suelto.pdf',
            slotKey: null,
            included: false,
          }),
        ],
      }),
    )

    expect(plan.entries.map((entry) => entry.name)).toEqual(['factura.pdf'])
    expect(plan.entries[0]?.documentLabel).toBe('Factura')
  })
})

describe('zipPlanSignature', () => {
  it('cambia al cambiar nombres, tamaños, inclusión o nombre del ZIP', () => {
    const base = buildZipPlan(
      input({
        files: [
          file({ id: 'a', name: 'factura.pdf', size: 100 }),
          file({ id: 'b', name: 'oc.pdf', size: 50, slotKey: 'oc' }),
        ],
        documents: [document(), document({ key: 'oc', label: 'OC' })],
      }),
    )
    const signature = zipPlanSignature(base.entries, base.zipName)

    const renamed = buildZipPlan(
      input({
        files: [
          file({ id: 'a', name: 'FACTURA.pdf', size: 100 }),
          file({ id: 'b', name: 'oc.pdf', size: 50, slotKey: 'oc' }),
        ],
        documents: [document(), document({ key: 'oc', label: 'OC' })],
      }),
    )
    expect(zipPlanSignature(renamed.entries, renamed.zipName)).not.toBe(signature)

    const resized = buildZipPlan(
      input({
        files: [
          file({ id: 'a', name: 'factura.pdf', size: 101 }),
          file({ id: 'b', name: 'oc.pdf', size: 50, slotKey: 'oc' }),
        ],
        documents: [document(), document({ key: 'oc', label: 'OC' })],
      }),
    )
    expect(zipPlanSignature(resized.entries, resized.zipName)).not.toBe(signature)

    const excluded = buildZipPlan(
      input({
        files: [
          file({ id: 'a', name: 'factura.pdf', size: 100 }),
          file({
            id: 'b',
            name: 'oc.pdf',
            size: 50,
            slotKey: 'oc',
            included: false,
          }),
        ],
        documents: [document(), document({ key: 'oc', label: 'OC' })],
      }),
    )
    expect(zipPlanSignature(excluded.entries, excluded.zipName)).not.toBe(signature)

    expect(zipPlanSignature(base.entries, 'otro.zip')).not.toBe(signature)
  })
})
