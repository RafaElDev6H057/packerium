import { describe, expect, it } from 'vitest'

import {
  MIN_UPDATE_CHECK_GAP_MS,
  OFFLINE_READY_MESSAGE,
  UPDATE_AVAILABLE_MESSAGE,
  UPDATE_CHECK_INTERVAL_MS,
} from '@/services/pwa'

describe('avisos de la PWA', () => {
  it('usa textos en español y no bloqueantes', () => {
    expect(UPDATE_AVAILABLE_MESSAGE).toContain('versión nueva')
    expect(UPDATE_AVAILABLE_MESSAGE).toContain('cuando termines')
    expect(OFFLINE_READY_MESSAGE).toContain('sin conexión')
  })

  it('revisa actualizaciones con una frecuencia razonable', () => {
    expect(UPDATE_CHECK_INTERVAL_MS).toBeGreaterThanOrEqual(15 * 60 * 1000)
    expect(MIN_UPDATE_CHECK_GAP_MS).toBeGreaterThan(0)
    expect(MIN_UPDATE_CHECK_GAP_MS).toBeLessThan(UPDATE_CHECK_INTERVAL_MS)
  })
})
