import { describe, expect, it } from 'vitest'

import {
  MAILTO_MAX_LENGTH,
  buildMailto,
  dedupeEmails,
  isValidEmail,
  joinRecipients,
  parseRecipients,
} from './emails'

const PERSONA = 'persona@ejemplo.com'
const OTRA = 'otra.persona@ejemplo.mx'
const TERCERA = 'tercera@ejemplo.com'
const CUARTA = 'cuarta@ejemplo.com'

describe('isValidEmail', () => {
  it('acepta correos con formato simple', () => {
    expect(isValidEmail(PERSONA)).toBe(true)
    expect(isValidEmail('  nombre+etiqueta@sub.ejemplo.mx  ')).toBe(true)
    expect(isValidEmail('PERSONA@EJEMPLO.COM')).toBe(true)
  })

  it('rechaza textos que no parecen correos', () => {
    expect(isValidEmail('')).toBe(false)
    expect(isValidEmail('persona')).toBe(false)
    expect(isValidEmail('persona@ejemplo')).toBe(false)
    expect(isValidEmail('@ejemplo.com')).toBe(false)
    expect(isValidEmail('persona@@ejemplo.com')).toBe(false)
    expect(isValidEmail('persona ejemplo@correo.com')).toBe(false)
    expect(isValidEmail('persona@ejemplo.')).toBe(false)
  })
})

describe('parseRecipients', () => {
  it('separa por comas, puntos y coma, espacios y saltos de línea', () => {
    const result = parseRecipients(
      `${PERSONA}, ${OTRA}; ${TERCERA}\n${CUARTA}`,
    )

    expect(result.valid).toEqual([PERSONA, OTRA, TERCERA, CUARTA])
    expect(result.invalid).toEqual([])
    expect(result.duplicates).toEqual([])
  })

  it('entiende el formato Nombre <correo> y quita ángulos y comillas', () => {
    const result = parseRecipients(
      `Nombre Apellido <${PERSONA}>, "Otra Persona" <${OTRA}>, <${TERCERA}>`,
    )

    expect(result.valid).toEqual([PERSONA, OTRA, TERCERA])
    expect(result.invalid).toEqual([])
  })

  it('separa varios correos pegados de golpe', () => {
    const result = parseRecipients(`${PERSONA} ${OTRA}\n${TERCERA}`)

    expect(result.valid).toEqual([PERSONA, OTRA, TERCERA])
  })

  it('deduplica sin distinguir mayúsculas y conserva la primera forma', () => {
    const result = parseRecipients(
      'Persona@Ejemplo.com, persona@ejemplo.com, PERSONA@EJEMPLO.COM',
    )

    expect(result.valid).toEqual(['Persona@Ejemplo.com'])
    expect(result.duplicates).toEqual(['persona@ejemplo.com'])
  })

  it('devuelve los textos rechazados sin mezclarlos con los válidos', () => {
    const result = parseRecipients(`foo, ${PERSONA}, persona@ejemplo`)

    expect(result.valid).toEqual([PERSONA])
    expect(result.invalid).toEqual(['foo', 'persona@ejemplo'])
  })

  it('ignora un texto vacío', () => {
    expect(parseRecipients('   ')).toEqual({
      valid: [],
      invalid: [],
      duplicates: [],
    })
  })
})

describe('dedupeEmails', () => {
  it('conserva la primera forma escrita y el orden', () => {
    expect(
      dedupeEmails([PERSONA, OTRA, OTRA.toUpperCase(), PERSONA.toUpperCase()]),
    ).toEqual([PERSONA, OTRA])
  })
})

describe('joinRecipients', () => {
  it('une los destinatarios con coma y espacio', () => {
    expect(joinRecipients([PERSONA, OTRA])).toBe(`${PERSONA}, ${OTRA}`)
    expect(joinRecipients([])).toBe('')
  })
})

describe('buildMailto', () => {
  it('codifica CC y asunto y separa los destinatarios con coma', () => {
    const result = buildMailto({
      to: [PERSONA, OTRA],
      cc: [TERCERA],
      subject: 'BARLET - ZZZZZZ',
    })

    expect(result.url).toBe(
      `mailto:${PERSONA},${OTRA}?cc=tercera%40ejemplo.com&subject=BARLET%20-%20ZZZZZZ`,
    )
    expect(result.url).not.toContain('+')
    expect(result.url).not.toContain('body=')
    expect(result.tooLong).toBe(false)
    expect(result.warning).toBeNull()
  })

  it('funciona sin destinatarios Para', () => {
    const result = buildMailto({
      to: [],
      cc: [TERCERA],
      subject: 'Prueba',
    })

    expect(result.url).toBe(
      'mailto:?cc=tercera%40ejemplo.com&subject=Prueba',
    )
  })

  it('omite el signo de interrogación cuando no hay CC ni asunto', () => {
    expect(
      buildMailto({ to: [PERSONA], cc: [], subject: '' }).url,
    ).toBe(`mailto:${PERSONA}`)
  })

  it('avisa cuando la URL supera el límite razonable', () => {
    const result = buildMailto({
      to: [PERSONA],
      cc: [OTRA],
      subject: 'x'.repeat(MAILTO_MAX_LENGTH),
    })

    expect(result.tooLong).toBe(true)
    expect(result.warning).toContain('muy largo')
    expect(result.warning).toContain(String(result.url.length))
  })
})
