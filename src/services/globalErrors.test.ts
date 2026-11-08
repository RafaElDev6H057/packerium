import { describe, expect, it } from 'vitest'

import {
  GLOBAL_ERROR_MESSAGE,
  describeGlobalError,
} from '@/services/globalErrors'

describe('errores globales', () => {
  it('devuelve el mensaje breve para la interfaz', () => {
    const details = describeGlobalError(new Error('fallo interno'))

    expect(details.message).toBe(GLOBAL_ERROR_MESSAGE)
    expect(details.detail).toBe('fallo interno')
  })

  it('acepta errores en texto y valores desconocidos', () => {
    expect(describeGlobalError('texto de error').detail).toBe('texto de error')
    expect(describeGlobalError({ code: 1 }).detail).toBeNull()
    expect(describeGlobalError(null).message).toBe(GLOBAL_ERROR_MESSAGE)
  })
})
