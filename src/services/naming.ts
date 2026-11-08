/**
 * Lógica pura de nombres de archivo (Hito 4).
 *
 * Sin Vue ni Pinia. El nombre final siempre se deriva de la base editable más
 * la extensión fija: `finalName = baseName + nameExtension`. La extensión
 * conserva el punto y el texto original (por ejemplo, `.JPG`); el Hito 6 podrá
 * cambiarla a `.pdf` sin tocar esta lógica.
 */

/** Longitud máxima de la base del nombre (sin extensión). */
export const MAX_BASE_NAME_LENGTH = 120

/** Caracteres que no se permiten en nombres de archivo. */
export const INVALID_FILE_NAME_CHARACTERS = [
  '/',
  '\\',
  ':',
  '*',
  '?',
  '"',
  '<',
  '>',
  '|',
] as const

export interface FileNameParts {
  /** Nombre sin extensión. Puede incluir puntos intermedios. */
  base: string
  /** Extensión con punto incluido (`".pdf"`); cadena vacía si no tiene. */
  extension: string
}

/** Datos mínimos para calcular el nombre final de un archivo. */
export interface NamePartsLike {
  baseName: string
  nameExtension: string
}

/** Archivo identificable para detectar colisiones de nombres. */
export interface NamedFile extends NamePartsLike {
  id: string
}

export type BaseNameValidation =
  | { ok: true; base: string; error: null }
  | { ok: false; base: string; error: string }

/** Grupo de archivos cuyo nombre final coincide sin distinguir mayúsculas. */
export interface NameCollision {
  /** Nombre final normalizado a minúsculas; sirve como clave del grupo. */
  key: string
  /** Variantes tal como se muestran (pueden diferir solo en mayúsculas). */
  names: string[]
  /** Ids de todos los archivos implicados. */
  fileIds: string[]
}

/**
 * Separa un nombre en base y extensión.
 *
 * Reglas:
 * - Un punto al inicio no cuenta como extensión (`.gitignore` no tiene).
 * - Un punto final tampoco cuenta como extensión (`termina-en-punto.`).
 * - Con varios puntos, la extensión es solo la última parte
 *   (`remision.final.JPG` → base `remision.final`, extensión `.JPG`).
 */
export function splitFileName(name: string): FileNameParts {
  const lastDot = name.lastIndexOf('.')
  if (lastDot <= 0 || lastDot === name.length - 1) {
    return { base: name, extension: '' }
  }
  return {
    base: name.slice(0, lastDot),
    extension: name.slice(lastDot),
  }
}

/**
 * Une la base editable con la extensión fija.
 *
 * `autoBaseName` permite que el Hito 9 derive el nombre final a partir del
 * emparejamiento sin guardar un nombre duplicado en el `WorkFile`. Cuando es
 * `null` o se omite, se usa la base editable normal.
 */
export function finalNameOf(
  file: NamePartsLike,
  autoBaseName: string | null = null,
): string {
  return `${autoBaseName ?? file.baseName}${file.nameExtension}`
}

/** Quita espacios de los extremos y colapsa los espacios repetidos. */
export function sanitizeBaseName(baseName: string): string {
  return baseName.replace(/\s+/g, ' ').trim()
}

const TRAILING_SUFFIX = /\s*\(\d+\)\s*$/

/** Detecta caracteres de control sin usar una expresión regular. */
function hasControlCharacters(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index)
    if (code <= 31 || code === 127) {
      return true
    }
  }
  return false
}

/**
 * Valida y normaliza la base escrita por el usuario.
 *
 * Devuelve siempre la base saneada en `base`; cuando `ok` es `false` incluye
 * un mensaje en español listo para mostrar en la interfaz.
 */
export function validateBaseName(baseName: string): BaseNameValidation {
  const base = sanitizeBaseName(baseName)

  if (hasControlCharacters(baseName)) {
    return {
      ok: false,
      base,
      error: 'El nombre no puede contener caracteres de control.',
    }
  }

  if (base.length === 0) {
    return {
      ok: false,
      base,
      error: 'El nombre no puede quedar vacío.',
    }
  }

  const foundInvalid = INVALID_FILE_NAME_CHARACTERS.filter((character) =>
    base.includes(character),
  )
  if (foundInvalid.length > 0) {
    return {
      ok: false,
      base,
      error: `El nombre no puede contener estos caracteres: ${foundInvalid.join(' ')}.`,
    }
  }

  if (base.endsWith('.')) {
    return {
      ok: false,
      base,
      error: 'El nombre no puede terminar en punto.',
    }
  }

  if (base.length > MAX_BASE_NAME_LENGTH) {
    return {
      ok: false,
      base,
      error: `El nombre es demasiado largo (máximo ${MAX_BASE_NAME_LENGTH} caracteres).`,
    }
  }

  return { ok: true, base, error: null }
}

/**
 * Encuentra los nombres finales repetidos comparando sin distinguir
 * mayúsculas y minúsculas. Solo devuelve grupos con dos o más archivos.
 *
 * El orden de los grupos sigue la primera aparición en la lista, para que la
 * interfaz sea estable mientras el usuario renombra.
 */
export function findNameCollisions(
  files: readonly NamedFile[],
): NameCollision[] {
  const groups = new Map<
    string,
    { names: string[]; fileIds: string[] }
  >()

  for (const file of files) {
    const finalName = finalNameOf(file)
    const key = finalName.toLowerCase()
    const group = groups.get(key)

    if (group) {
      group.fileIds.push(file.id)
      if (!group.names.includes(finalName)) {
        group.names.push(finalName)
      }
      continue
    }

    groups.set(key, { names: [finalName], fileIds: [file.id] })
  }

  return [...groups.entries()]
    .filter(([, group]) => group.fileIds.length > 1)
    .map(([key, group]) => ({
      key,
      names: group.names,
      fileIds: group.fileIds,
    }))
}

function suffixFor(index: number): string {
  return ` (${index})`
}

/**
 * Devuelve la siguiente base libre para agregar un sufijo legible: `(2)`,
 * `(3)`… Evita repetir sufijos ya presentes y respeta el límite de longitud.
 *
 * `takenFinalNames` debe incluir los nombres finales de los demás archivos; el
 * archivo que se está renombrando no debe incluirse.
 */
export function nextAvailableBaseName(
  baseName: string,
  nameExtension: string,
  takenFinalNames: Iterable<string>,
): string {
  const taken = new Set(
    Array.from(takenFinalNames, (name) => name.toLowerCase()),
  )
  const sanitized = sanitizeBaseName(baseName)
  const root = (
    sanitized.replace(TRAILING_SUFFIX, '').trim() ||
    sanitized ||
    'archivo'
  ).trim()

  for (let index = 2; index <= 9999; index += 1) {
    const suffix = suffixFor(index)
    const maxRootLength = Math.max(1, MAX_BASE_NAME_LENGTH - suffix.length)
    const clippedRoot =
      root.length > maxRootLength
        ? root.slice(0, maxRootLength).trimEnd()
        : root
    const candidateBase = `${clippedRoot}${suffix}`
    const candidateName = `${candidateBase}${nameExtension}`
    if (!taken.has(candidateName.toLowerCase())) {
      return candidateBase
    }
  }

  // Caso extremo: no hay sufijo libre entre 2 y 9999. Se devuelve la base
  // saneada sin sufijo; la colisión seguirá visible como advertencia.
  return root
}
