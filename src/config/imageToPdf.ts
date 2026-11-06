/**
 * Configuración de la conversión imagen → PDF (Hito 6).
 *
 * Todos los valores ajustables viven aquí para no repartirlos por el código.
 * Las medidas de página están en puntos (1 pt = 1/72 de pulgada), que es la
 * unidad nativa de PDF.
 */

/** Lado largo máximo, en píxeles, de la imagen que se incrusta en el PDF. */
export const MAX_LONG_EDGE = 2000

/** Calidad JPEG usada al redimensionar o recomprimir la imagen. */
export const JPEG_QUALITY = 0.8

/** Ancho de una hoja A4 en puntos. */
export const A4_WIDTH_PT = 595.28

/** Alto de una hoja A4 en puntos. */
export const A4_HEIGHT_PT = 841.89

/** Margen uniforme alrededor de la imagen en cada página, en puntos. */
export const PDF_PAGE_MARGIN_PT = 24

/** Fondo blanco para imágenes con transparencia (PNG). */
export const PDF_BACKGROUND_COLOR = '#ffffff'

/** Tipo MIME y extensión del resultado. */
export const PDF_MIME_TYPE = 'application/pdf'
export const PDF_EXTENSION = '.pdf'

/** Extensiones y MIME que este hito puede convertir. */
export const CONVERTIBLE_IMAGE_EXTENSIONS = ['jpg', 'jpeg', 'png'] as const
export const CONVERTIBLE_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png'] as const
