import { describe, expect, it } from 'vitest'

import {
  BEFORE_UNLOAD_MESSAGE,
  UPDATE_CONFIRMATION_MESSAGE,
  beforeUnloadMessage,
  hasWorkInProgress,
  shouldConfirmBeforeUpdate,
  shouldGuardBeforeUnload,
  updateConfirmationMessage,
} from '@/services/workLoss'

describe('protección del trabajo en curso', () => {
  it('no protege cuando no hay archivos ni marcas', () => {
    expect(hasWorkInProgress(0, 0)).toBe(false)
    expect(shouldGuardBeforeUnload(0)).toBe(false)
    expect(beforeUnloadMessage(0)).toBeNull()
    expect(shouldConfirmBeforeUpdate(0, 0)).toBe(false)
    expect(updateConfirmationMessage(0, 0)).toBeNull()
  })

  it('protege el cierre solo con archivos cargados', () => {
    expect(shouldGuardBeforeUnload(1)).toBe(true)
    expect(beforeUnloadMessage(1)).toBe(BEFORE_UNLOAD_MESSAGE)
    expect(beforeUnloadMessage(0)).toBeNull()
  })

  it('las marcas manuales también cuentan para la actualización', () => {
    expect(hasWorkInProgress(0, 2)).toBe(true)
    expect(shouldConfirmBeforeUpdate(0, 1)).toBe(true)
    expect(updateConfirmationMessage(0, 1)).toBe(UPDATE_CONFIRMATION_MESSAGE)
  })

  it('confirma la actualización cuando hay archivos', () => {
    expect(updateConfirmationMessage(3, 0)).toBe(UPDATE_CONFIRMATION_MESSAGE)
  })

  it('trata conteos negativos como ausencia de trabajo', () => {
    expect(hasWorkInProgress(-1, -1)).toBe(false)
    expect(shouldGuardBeforeUnload(-1)).toBe(false)
  })
})
