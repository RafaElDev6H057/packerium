# Empaquetador de entregas

PWA mobile-first para preparar el paquete de documentos de una entrega
(factura, XML, remisiones, órdenes de compra…), comprimirlo en un ZIP y
enviarlo por Gmail. **Todo se procesa en el navegador**: no hay backend, no hay
base de datos y ningún documento sale del teléfono.

La app está pensada para usarse casi siempre desde un **Samsung Galaxy A33**
(Android + Chrome) con Gmail, aunque funciona en cualquier navegador moderno.

## Estado

Los hitos 1 a 11, el **Hito 8.1** (retiro de Compartir), el refactor visual
12A + 12B y el **Hito 13** (auto-asignación de XML y factura por UUID) están
completos. El refactor se fusionó a `main` en el merge `4516d6c`; el commit
vigente de `main` es `31713d9`. El Hito 13 vive en la rama `docs-pulido`
(commit de código `6fb1454`) y aún no se fusiona. El detalle verificado, las
decisiones técnicas y los pendientes viven en
[`docs/PROGRESS.md`](docs/PROGRESS.md), que es la fuente de verdad del proyecto.

- Hitos 1–8: estructura, clientes, checklist, archivos, renombrado, CFDI,
  conversión a PDF, correo editable y ZIP (Compartir retirado en 8.1).
- Hito 9: emparejamiento OC ↔ remisión.
- Hito 10: ayuda para la consulta del SAT.
- Hito 11: actualización de PWA con aviso, protección contra pérdida de
  trabajo, robustez móvil, accesibilidad y documentación.
- Hitos 12A y 12B: pantalla principal compacta con paneles tipo hoja inferior,
  tarjetas de archivo compactas y una sola ubicación por dato.
- Hito 13: auto-asignación del XML y de la factura PDF por UUID, con avisos no
  bloqueantes y opt-out manual.

## Privacidad

- Los archivos se leen con las APIs del navegador y se procesan en memoria.
- No se suben a ningún servidor, no se usa `localStorage` como fuente de verdad
  y no se envía telemetría.
- Las pruebas y esta documentación usan fixtures y correos ficticios. Los
  correos de contacto reales de cada cliente viven solo en
  `src/data/clients.json`; el repositorio es privado y la app es de uso
  personal. No agregues facturas ni XML reales al repositorio.

## Requisitos

- Node.js **20.19+** (probado con Node 24).
- npm 10+.
- Para instalar la PWA: Chrome en Android y HTTPS (Vercel recomendado; también
  funciona en Netlify, Cloudflare Pages, GitHub Pages o cualquier hosting
  estático con TLS).

## Comandos

```bash
npm install       # instalar dependencias
npm run dev       # servidor de desarrollo (http://localhost:5173)
npm run build     # type-check + build de producción en dist/
npm run preview   # servir dist/ localmente
npm run test      # Vitest en modo watch
npm run test:run  # Vitest una sola vez
npm run lint      # ESLint
npm run icons     # regenerar los íconos PNG de public/
```

## Cómo se usa: flujo diario

### 1. Elegir cliente

Abre la app y elige el perfil en el **selector de cliente del encabezado**. Se
cargan sus documentos, sus correos y su asunto. Si cambias de cliente con
archivos o marcas, la app pide confirmación porque reinicia la entrega.

### 2. Cargar archivos

Usa **Agregar archivos** para elegir PDF, XML o imágenes, o **Tomar foto** para
abrir la cámara. Puedes agregar en varias tandas. Cada archivo aparece en una
tarjeta compacta con miniatura o ícono, nombre final, tamaño y su selector de
documento.

- Toca la miniatura de una imagen para verla ampliada.
- En PDF, XML u otros, toca el ícono o usa **Más opciones → Abrir archivo**.
- Los duplicados exactos se omiten con un aviso.
- Si el total supera los 25 MB habituales de Gmail, solo se muestra un aviso en
  el **Resumen del ZIP**.

### 3. Asignar cada archivo a su documento

En **¿Qué documento es?** elige el slot correspondiente. La asignación es
manual, con dos excepciones deterministas:

- El **XML** se asigna solo al documento del XML (`isCfdiSource`) si está libre.
  Si ya hay uno, el nuevo queda **sin asignar** y se avisa.
- La **factura PDF** se asigna sola al documento marcado con
  `matchCfdiUuid` cuando su **nombre original coincide con el UUID** del CFDI
  (sin extensión, sin distinguir mayúsculas y recortando espacios). Si hay
  varios PDF coincidentes, se asigna el primero y se avisa.

La app nunca sobrescribe una asignación existente. Si desasignas o reasignas a
mano un archivo que se había asignado solo, la app **no vuelve a tocarlo**. Los
avisos son no bloqueantes, se pueden cerrar y desaparecen solos; la tarjeta del
archivo auto-asignado muestra la insignia **Auto**. Los archivos se agrupan en
**Sin asignar** y en un grupo por cada documento, en el orden del perfil.

El checklist combina archivos y marcas manuales. Un documento está listo si
tiene al menos un archivo asignado o si lo marcaste a mano. **El checklist solo
advierte: nunca bloquea el ZIP.**

### 4. Renombrar y opciones por archivo

En cada tarjeta:

- **Renombrar** está siempre visible. Escribe libremente la base del nombre o
  toca una sugerencia (`FIRMA REM`, `FIRMA FAC`, `FIRMA OC`, `REMISION`…).
- La extensión se conserva y no se edita.
- **Más opciones (⋯)** reúne incluir en el ZIP, abrir el archivo, restaurar el
  nombre original, usar el nombre automático, agregar sufijo y quitar el archivo
  (con confirmación).

Si dos nombres finales coinciden, la tarjeta muestra la insignia **Nombre
repetido** y ofrece **Agregar sufijo (2)**, `(3)`, etc. Las colisiones
**bloquean** la generación del ZIP hasta resolverlas; el resto de avisos no
bloquea y se detalla en el **Resumen del ZIP**.

### 5. Convertir una imagen a PDF (opcional)

En una tarjeta JPEG/PNG toca **Convertir a PDF**. La app reduce la imagen,
respeta la orientación y genera un PDF de una página. En el ZIP va **solo el
PDF**; la imagen original no se incluye. **Deshacer conversión** está disponible
siempre, incluso después de generar el ZIP (en ese caso el ZIP queda
desactualizado y hay que regenerarlo).

Las fotos HEIC/HEIF se conservan, pero no se previsualizan ni se convierten; usa
JPEG o PNG.

### 6. Emparejar órdenes de compra y remisiones (OSSA)

Si el perfil declara emparejamiento, cada remisión muestra **Emparejar con:
Órdenes de compra**. Elige la OC correspondiente y la remisión se renombra sola
como `Remision {nombre de la OC}`. Si renombras la OC, el nombre de la remisión
se actualiza.

- Puedes emparejar varias remisiones con la misma OC: se agregan `(2)`, `(3)`…
- También puedes usar **Emparejar por orden de carga** para completar solo las
  parejas libres.
- Si el número de OCs y remisiones no coincide, solo se muestra un aviso.
- Si renombras una remisión a mano, conserva la pareja pero deja de seguir a la
  OC; **Usar nombre automático** lo reactiva.

### 7. Datos del XML (CFDI)

Asigna el XML de la factura a su documento; si el slot del XML está libre, la
app lo asigna sola al agregarlo. La app extrae y muestra:

- **Sufijo del UUID**, destacado y con botón de copiar.
- UUID completo, RFC Emisor y RFC Receptor, cada uno con su botón **Copiar**.

El asunto y el nombre del ZIP se previsualizan con esos datos. Sin XML se usan
las plantillas literales y el ZIP se llamará `paquete.zip` con un aviso.

### 8. Ayuda para la consulta del SAT (JRC)

En perfiles con `showSatHelper`, el panel **XML y SAT** incluye la ayuda:

1. Copia el folio fiscal (UUID) y los RFC.
2. Abre el portal del SAT en otra pestaña.
3. Resuelve el captcha y guarda la consulta como PDF.
4. Vuelve a la app y asigna ese PDF a **Consulta de verificación de
   comprobantes fiscales (SAT)**.

La app **no automatiza el captcha**, no hace scraping y no prellena el portal.

### 9. Revisar el correo

En **Correo** revisa o edita **Para**, **CC** y **Asunto**. Puedes escribir
varios correos separados por coma, espacio o punto y coma, pegarlos juntos o
quitarlos con la × de cada chip.

- El asunto se calcula con el XML; si lo editas a mano, ya no se sobrescribe.
- **Restaurar asunto automático** y **Restaurar destinatarios del perfil**
  vuelven a los valores del JSON.
- Usa **Copiar** para llevar los datos a Gmail si el `mailto:` no los rellena.

### 10. Generar el ZIP

Revisa el **Resumen del ZIP**: nombres finales, tamaño total, archivos incluidos,
bloqueos y todas las advertencias. Para dejar un archivo fuera, usa **Más
opciones → Incluir en el ZIP** en su tarjeta.

Toca **Generar ZIP**. La app procesa un archivo a la vez y muestra el progreso.
Si cambia cualquier cosa del paquete, el ZIP queda **desactualizado** y hay que
regenerarlo.

### 11. Descargar y adjuntar en Gmail

1. Toca **Descargar ZIP** y guarda el archivo en el teléfono (normalmente en
   **Descargas**).
2. Toca **Abrir Gmail con el correo listo**. Se abre Gmail con Para, CC y
   Asunto.
3. Adjunta el ZIP manualmente con el clip (**Adjuntar archivo**) desde
   Descargas.

El `mailto:` **no adjunta archivos**; por eso el ZIP se descarga aparte. No se
usa la Web Share API porque Chrome en Android no comparte ZIP de forma fiable.

### 12. Empezar de nuevo

**Empezar de nuevo** pide confirmación, vacía archivos, checklist, XML, correo
editado y ZIP, y conserva el cliente seleccionado. Es útil para preparar la
siguiente entrega sin volver a elegir el perfil.

### Avisos de la PWA

- La primera vez que la app queda cacheada aparece **«Lista para funcionar sin
  conexión»**. Puedes cerrar el aviso.
- Cuando hay una versión nueva aparece **«Hay una versión nueva. Actualiza
  cuando termines tu envío»**. La app **no recarga sola**.
- Si hay archivos o marcas, **Actualizar ahora** pide confirmación porque no hay
  persistencia y se perdería el trabajo.
- La app revisa si hay versión nueva al volver a primer plano y cada hora,
  aproximadamente.

## Instalar la PWA en Android

1. Abre la URL de la app en **Chrome** (debe ser HTTPS).
2. Toca el menú **⋮** y elige **Instalar aplicación** o **Agregar a la pantalla
   de inicio**.
3. Confirma. La app se abre en modo independiente (`standalone`), con su ícono
   y sin la barra del navegador.
4. La primera vez necesita conexión para cachear la app. Después puede abrirse
   sin conexión; el envío de Gmail sí requiere internet.

## Configurar clientes (`src/data/clients.json`)

El JSON se valida al arrancar. Si algo está mal, la app muestra el error en
pantalla con la ruta del problema. Los cambios requieren recargar la app.

### `defaults`

Valores que heredan los clientes que no los definan:

| Campo             | Descripción                                                        |
| ----------------- | ------------------------------------------------------------------ |
| `cc`              | Arreglo de correos en copia (obligatorio, no puede ir vacío)       |
| `subjectTemplate` | Plantilla del asunto; por defecto `BARLET - {uuidSuffix}`           |
| `body`            | Cuerpo del correo (vacío = solo el ZIP adjunto)                    |
| `zipNameTemplate` | Nombre del ZIP sin `.zip`; por defecto `{uuidSuffix}`               |

Variables disponibles: `{uuidSuffix}`, `{uuid}`, `{rfcEmisor}`,
`{rfcReceptor}` y `{clientName}`. En `autoRenameTemplate` también existe
`{pairedBaseName}`.

Otros campos globales:

- `renameSuggestions`: textos sugeridos al renombrar.
- `satVerifyUrl`: portal del SAT para perfiles con `showSatHelper: true`. Debe
  ser una URL `https` válida.

### Agregar un cliente nuevo

No hace falta tocar código: agrega un objeto al arreglo `clients` y recarga.

```json
{
  "id": "mi-cliente",
  "name": "Mi Cliente",
  "to": ["destinatario@example.com"],
  "cc": ["copia@example.com"],
  "subjectTemplate": "BARLET - {uuidSuffix}",
  "showSatHelper": false,
  "documents": [
    {
      "key": "factura",
      "label": "Factura",
      "kind": "pdf",
      "required": true,
      "multiple": false,
      "matchCfdiUuid": true
    },
    {
      "key": "xml",
      "label": "XML de la factura",
      "kind": "xml",
      "required": true,
      "multiple": false,
      "isCfdiSource": true
    },
    {
      "key": "oc",
      "label": "Orden de compra",
      "required": true,
      "multiple": false
    },
    {
      "key": "remision",
      "label": "Remisión",
      "required": true,
      "multiple": false
    }
  ]
}
```

Reglas:

- `id`: minúsculas, números y guiones; no se puede repetir.
- `to` y `cc`: arreglos de correos. Si omites `cc`, se usa `defaults.cc`.
  Puedes dejar `to` vacío (`[]`) y escribirlo en pantalla.
- `documents[].key`: único dentro del cliente; identifica al slot.
- `multiple: true`: el slot admite varios archivos.
- `required`: solo afecta avisos del checklist; nunca bloquea el ZIP.
- `isCfdiSource: true`: ese XML alimenta el UUID y los RFC del correo.
- `matchCfdiUuid: true`: la **factura** recibe automáticamente el PDF cuyo
  nombre original coincide con el UUID. Debe ser `kind: "pdf"` y
  `multiple: false`; **solo un documento por cliente**. Sin `isCfdiSource` en el
  cliente, la validación solo advierte.
- `showSatHelper: true`: muestra la ayuda del SAT. Requiere un documento de
  verificación en el checklist.
- `pairsWith`: clave del documento con el que se empareja (por ejemplo `"oc"`).
  Requiere `autoRenameTemplate`, por ejemplo `"Remision {pairedBaseName}"`.

> El `src/data/clients.json` real ya incluye los correos de contacto de todos
> los clientes (OSSA, Dicom, JRC y Pipas Ledesma). Esta documentación y los
> ejemplos usan direcciones ficticias; no copies correos reales a los documentos
> ni a las pruebas. El repositorio es privado y la app es de uso personal.

## Despliegue en Vercel (raíz del dominio)

El despliegue objetivo es **Vercel en la raíz** (`base: '/'`). La app es
estática, así que también funciona en Netlify, Cloudflare Pages o GitHub Pages.

### Desde la interfaz de Vercel

1. Sube el repositorio a GitHub/GitLab/Bitbucket.
2. En Vercel, **Add New → Project** e importa el repositorio.
3. Vercel detecta **Vite** automáticamente. Si no, configura:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
   - **Node.js Version:** 20.19 o superior.
4. No definas `VITE_BASE_PATH` (o déjalo en `/`) para publicar en la raíz.
5. Deploy. La URL de producción debe abrirse con HTTPS para que el service
   worker y la instalación de la PWA funcionen.

### Desde la terminal

```bash
npm install -g vercel
vercel          # primera vez: vincula el proyecto
vercel --prod   # despliegue de producción
```

### Subruta opcional

Si algún día publicas bajo una subruta (por ejemplo GitHub Pages en
`/packerium/`), compila con:

```bash
VITE_BASE_PATH=/packerium/ npm run build
```

Ese valor se aplica a `base` de Vite y al manifest de la PWA. En Vercel en la
raíz no lo uses.

## Problemas conocidos y limitaciones

- **Cero persistencia.** Archivos, nombres, emparejamientos, XML, correo y ZIP
  viven en memoria. Al recargar o cerrar la pestaña se pierden. Por eso la PWA
  no se actualiza sola y la app intenta avisar antes de recargar.
- **El aviso de recarga puede no aparecer en móvil.** Chrome en Android ignora
  el texto de `beforeunload` y a veces el diálogo completo. Es una red de
  seguridad, no una garantía.
- **HEIC/HEIF no se convierte.** Se detecta y se conserva, pero no se
  previsualiza ni se pasa a PDF. Usa JPEG o PNG.
- **Adjuntar el ZIP en Gmail es manual.** `mailto:` no permite adjuntos; el ZIP
  se descarga y se adjunta con el clip desde Descargas. La Web Share API no es
  fiable con ZIP en Chrome Android.
- **El captcha del SAT es manual.** La app solo copia los datos y abre el
  portal; no automatiza la consulta.
- **Límite de Gmail.** Si el ZIP supera ~25 MB, se advierte pero no se bloquea.
  Gmail podría rechazar el adjunto.
- **Colisiones de nombres.** Bloquean la generación del ZIP hasta aplicar un
  sufijo `(2)`, `(3)`… desde **Más opciones** de la tarjeta o desde el resumen.
- **Auto-asignación de la factura.** Solo funciona si el **nombre original del
  PDF coincide exactamente con el UUID** del CFDI (sin extensión, recortado y sin
  distinguir mayúsculas). Si el nombre es distinto, la factura queda sin asignar
  y solo se avisa. El XML se detecta por extensión `.xml` o MIME XML. El
  comportamiento con archivos reales en el Galaxy A33 queda **No verificado**
  desde el repositorio.
- **Sin backend ni historial.** No hay cuentas, base de datos ni registro de
  envíos.
- **Verificación en dispositivo.** La lógica está cubierta por pruebas
  unitarias. **Verificado por el usuario en el Galaxy A33 (reporte manual, 9 de
  noviembre de 2026):** emparejamiento OC ↔ remisión, ayuda SAT (enlace, datos
  copiables y asignación del PDF), paneles/menú/chips/tarjetas compactas y el
  flujo Generar ZIP → Descargar → Abrir Gmail con Para, CC y asunto. Siguen
  pendientes de probar la instalación real de la PWA, el modo sin conexión, la
  actualización en Vercel, el rendimiento con 8 + 8 archivos pesados, la
  conversión de fotos reales de cámara, HEIC, el captcha del SAT y la
  auto-asignación con nombres reales de factura y UUID.

## Estructura del proyecto

```
src/
  main.ts                 # arranque de Vue, Pinia y manejo global de errores
  App.vue                 # shell de la app, pantalla y paneles
  data/clients.json       # perfiles de cliente (fuente de verdad)
  config/                 # constantes de conversión imagen → PDF
  types/                  # tipos de cliente, checklist, archivos, CFDI, pairing
  services/               # lógica pura: validación, CFDI, nombres, ZIP, PDF, auto-asignación…
  stores/                 # Pinia: sesión, archivos, CFDI, correo, ZIP, pairing, auto-asignación, avisos, UI
  composables/            # portapapeles, PWA, protección de trabajo y paneles
  components/             # tarjetas, checklist, correo, ZIP, SAT, menú y avisos
  assets/styles/main.css  # CSS propio con variables (claro/oscuro)
public/                   # íconos PWA y favicon
scripts/                  # generador de íconos
docs/PROGRESS.md          # estado verificado, decisiones y pendientes
docs/UI-MIGRACION.md      # inventario del refactor visual 12A/12B
```

## Verificación

Antes de cerrar un cambio:

```bash
npm run test:run
npm run lint
npm run build
```

El build debe generar `dist/` con `sw.js`, `manifest.webmanifest` y los chunks
dinámicos de `pdf-lib` y `fflate` dentro del precache del service worker.
