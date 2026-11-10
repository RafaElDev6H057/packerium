# PROGRESS — Empaquetador de entregas

> Seguimiento de los hitos de `AGENTS.md` (sección 14). Última revisión:
> **10 de noviembre de 2026**, rama `docs-pulido`, commit de código **`6fb1454`**
> (Hito 13). La rama parte de `main` en **`31713d9`**; el refactor visual
> **12A + 12B ya se fusionó a `main`** en el merge **`4516d6c`**.
>
> Este documento se **comprimió al cerrar el Hito 11**: los hitos 1–8 quedan
> como resumen ejecutivo (el detalle completo está en el historial de Git); los
> hitos 9–13 conservan el detalle técnico. Las decisiones, limitaciones y el
> historial de commits se mantienen completos.
>
> Criterio de verificación:
>
> - **Verificado**: se comprobó en el repositorio o ejecutando comandos.
> - **Verificado por el usuario en el Galaxy A33 (reporte manual, fecha)**: el
>   usuario lo probó en su teléfono y lo reportó; no se puede reproducir desde
>   el repositorio.
> - **No verificado**: no se pudo comprobar; no se completan datos por
>   inferencia.

## 1. Estado actual

| Hito | Descripción | Estado |
| --- | --- | --- |
| 1 | Scaffolding: Vite + Vue 3 + TS + Pinia + PWA, estructura, `clients.json`, tipos y validación | Completado |
| 2 | Selección de cliente y checklist manual | Completado |
| 3 | Carga de archivos y asignación a slots, miniaturas y vista de archivos | Completado |
| 4 | Renombrado mixto (texto libre + sugerencias, extensión fija y colisiones) | Completado |
| 5 | Lectura de XML (CFDI) | Completado |
| 6 | Conversión imagen → PDF | Completado |
| 7 | Correo editable | Completado |
| 8 | Generación y descarga de ZIP (Compartir retirado en 8.1) | Completado |
| 9 | OSSA: emparejamiento OC ↔ remisión | Completado |
| 10 | Ayuda SAT para JRC | Completado |
| 11 | Pulido PWA, robustez móvil, accesibilidad, documentación y despliegue | Completado |
| 12A | Refactor visual: pantalla principal compacta y paneles tipo hoja inferior | Completado |
| 12B | Segunda parte del refactor visual: tarjetas compactas y auditoría de repeticiones | Completado |
| 13 | Auto-asignación del XML y de la factura por UUID del CFDI | Completado |

**El refactor visual está completo y fusionado a `main`** (merge `4516d6c`).
El **Hito 13** está implementado en la rama `docs-pulido` (commit de código
`6fb1454`) y aún no se fusiona a `main`. No queda pendiente de código de los
hitos cerrados; lo que falta es verificación en el dispositivo real y en
producción (ver sección 11).

### Verificación vigente (10 de noviembre de 2026, `docs-pulido`)

Datos obtenidos de la rama `docs-pulido` con el código del Hito 13
(`6fb1454`), antes de editar la documentación:

- `npm run test:run`: **27 archivos, 318 pruebas, todas en verde**.
- `npm run lint`: **sin hallazgos**.
- `npm run build`: **sin errores** (`vue-tsc --noEmit` + `vite build`).
- Bundle inicial `index-BFNn2mPU.js`: **197.78 kB** (gzip 66.91 kB).
- CSS `index-BkTqPh3w.css`: **32.43 kB** (gzip 5.96 kB).
- Chunk dinámico de `pdf-lib` `es-Cpn2QuqF.js`: **428.46 kB** (gzip 178.44 kB).
- Chunk dinámico de `fflate` `browser-BRcLThYK.js`: **11.30 kB** (gzip 5.17 kB).
- Chunk de `workbox-window` `workbox-window.prod.es5-Bd17z0YL.js`: **5.65 kB**
  (gzip 2.20 kB).
- Precache del service worker: **12 entradas, 661.06 KiB**, incluye
  `assets/es-Cpn2QuqF.js` (pdf-lib) y `assets/browser-BRcLThYK.js` (fflate), así
  que convertir a PDF y generar el ZIP funcionan sin conexión tras la primera
  visita.
- Archivos generados: `dist/sw.js` y `dist/workbox-2fbc6a65.js`.

Los números del cierre del Hito 11 se conservan en la sección 6 como histórico.

## 2. Historial de commits

| Commit | Contenido |
| --- | --- |
| `e5f8b2c` | Commit inicial: Hito 1, `AGENTS.md`, README, configuración y assets. |
| `159ad2e` | Hito 2: selección de cliente y checklist manual (15 archivos, +1223/−70). |
| `d7beb8c` | Primer `PROGRESS.md`. |
| `90cfaa5` | Hito 3: carga de archivos y asignación (20 archivos, +1903/−88). |
| `a055337` | Documentación del Hito 3. |
| `0244693` | Limpieza de avisos locales al cambiar de cliente. |
| `86378d8` | Hito 4: renombrado mixto (13 archivos, +1085/−11). |
| `3d7ad55` | Documentación del Hito 4. |
| `26d328c` | Hito 5: lectura de XML/CFDI (20 archivos, +1880/−6). |
| `70dae70` | Hito 6: conversión imagen → PDF (15 archivos, +1569/−5). |
| `5db2a2b` | Hito 7: correo editable (9 archivos, +1339/−117). |
| `4cb3ceb` | Hito 8: ZIP y descarga (24 archivos, +2362/−49); agrega `fflate`. |
| `da2d4b0` | Hito 8.1: retiro de Compartir (6 archivos, +73/−340). |
| `793a03e` | Hito 9: emparejamiento OC ↔ remisión (21 archivos, +2484/−32). |
| `b950eff` | Hito 10: ayuda SAT para JRC (6 archivos, +528/−1). |
| `78f62da` | Documentación de los hitos 9–10. |
| `dd5e094` | Hito 11: PWA con aviso de actualización y protección del trabajo (20 archivos, +673/−16). |
| `4d00805` | Hito 12A: pantalla principal compacta y paneles tipo hoja inferior (17 archivos, +1751/−279). |
| `20c640f` | Documentación del Hito 12A. |
| `a20247e` | Hito 12B: tarjeta de archivo compacta y auditoría de repeticiones (13 archivos, +795/−377). |
| `9db00ee` | Documentación del Hito 12B. |
| `f8b05e9` | `chore(clients)`: actualiza las direcciones de correo en `src/data/clients.json` (1 archivo, +135/−25). |
| `4516d6c` | **Merge de `ui-refactor` a `main`** (31 archivos, +3158/−724); integra 12A, 12B, la documentación y el cambio de correos. |
| `31713d9` | `test`: desacoplar las pruebas del `clients.json` real (2 archivos, +59/−12). Commit vigente de `main`. |
| `56779d1` | `docs`: alinear `AGENTS.md` y `README.md` con el estado real de `main` (2 archivos, +208/−75). |
| `6e3a57c` | `docs`: actualizar `PROGRESS.md` y `UI-MIGRACION.md` al merge de `main` (2 archivos, +159/−69). |
| `6fb1454` | Hito 13: auto-asignación de XML y factura por UUID (19 archivos, +1222/−20). |
| «commit de esta documentación» | Actualización de la documentación del Hito 13 (rama `docs-pulido`). El hash no se puede conocer antes de crearlo; queda registrado en el historial de Git. |

El commit de documentación del Hito 11 es `b6410e4`. No es posible verificar
desde el historial si el Hito 1 se desarrolló antes de inicializar Git; lo
confirmado es qué archivos quedaron en cada commit.

## 3. Hitos 1–8 (resumen)

### Hito 1 — Scaffolding

Proyecto Vue 3 + TypeScript + Pinia + PWA en la raíz, sin backend ni
persistencia. Stack verificado: Vue 3.5.45, Pinia 4.1.0, Vite 8.3.6,
TypeScript 5.9.3, `vite-plugin-pwa` 2.0.0, Vitest 5.1.0 y ESLint 10.14.0.
TypeScript se mantiene en 5.9.3 porque `typescript-eslint` aún no soporta TS 7.
CSS propio con variables y modo claro/oscuro.

- `src/data/clients.json` con `version: 1`, `defaults` (`cc`, asunto, cuerpo y
  plantilla del ZIP), sugerencias de renombrado y los cuatro clientes.
- `parseClientsConfig` devuelve una unión discriminada
  `{ ok: true, config, warnings } | { ok: false, errors, warnings }`; nunca
  lanza excepciones y produce mensajes en español con la ruta del problema.
- Validación: `version` exactamente 1; `defaults.cc` no vacío; variables
  permitidas `{uuidSuffix}`, `{uuid}`, `{rfcEmisor}`, `{rfcReceptor}` y
  `{clientName}` (`{pairedBaseName}` solo en `autoRenameTemplate`); ids únicos
  en kebab-case; `to` vacío solo advierte; correos deduplicados; `key` de
  documento única; `kind` entre `pdf`, `xml`, `image` u `other`; `pairsWith`
  debe apuntar a otro documento del mismo cliente y requiere plantilla.
- `resolveClient` aplica la herencia de `cc`, asunto, cuerpo y nombre del ZIP;
  `showSatHelper` es `false` por defecto.
- PWA con manifest en español (`es-MX`, `standalone`, orientación vertical) y
  `VITE_BASE_PATH` para publicar bajo subruta.
- `public/` con íconos 192/512, maskable, favicon y apple-touch-icon;
  `scripts/generate-icons.mjs` los regenera con `node:zlib`.
- Verificación: build y lint limpios; `validation.test.ts` con 17 pruebas.

### Hito 2 — Selección de cliente y checklist

- Desplegable con «Selecciona un cliente»; al elegir se cargan documentos,
  correos y asunto del perfil.
- Checklist manual por documento con badge **Requerido/Opcional** y estado
  **Falta/Listo/Sin marcar**. El renglón completo es el área táctil (56 px); el
  checkbox visual mide 28 × 28 px.
- Slots `multiple` con contador y botones − / + de 48 × 48 px, sin máximo.
- Progreso «X de Y documentos listos», pendientes requeridos resaltados y
  opcionales aparte. El checklist **solo advierte, nunca bloquea**.
- Confirmación nativa al cambiar de cliente con marcas; correo en solo lectura
  en esta etapa; cero persistencia.
- `stores/session.ts` con `currentClientId` y `checklist`; servicios puros en
  `services/checklist.ts` (`emptyChecklist`, `toggleSingle`, `addEntry`,
  `removeLastEntry`, `countEntries`, `calculateProgress`).
- Verificación: 36 pruebas en 4 archivos; build y lint limpios.

### Hito 3 — Carga de archivos y asignación

- **Agregar archivos** (selector múltiple) y **Tomar foto**
  (`capture="environment"`). Los archivos se acumulan en tarjetas con nombre
  original, tipo y tamaño legible.
- Imágenes con miniatura y modal ampliado (botón, fondo o `Escape`); PDF, XML y
  otros se abren en pestaña nueva con `noopener,noreferrer`.
- **Asignación manual** con «¿Qué documento es?». Los archivos sin asignar
  quedan en **Sin asignar**; los clasificados en **Asignados**. Un documento
  está listo con archivos asignados **o** una marca manual.
- **Duplicados** (mismo nombre + tamaño + `lastModified`) se omiten con aviso.
  Aviso suave si el total supera 25 MB.
- Cambio de cliente con confirmación; quitar archivo con confirmación; los
  object URLs se revocan al quitar, reiniciar o cambiar de cliente.
- **HEIC/HEIF** se detecta por extensión o MIME, se conserva y muestra un ícono
  genérico con aviso; no se previsualiza.
- Decisión clave: la asignación vive en `WorkFile.slotKey`, no en
  `SlotEntry.fileId`; hay una sola fuente de verdad.
- Verificación: 65 pruebas en 6 archivos; build y lint limpios.

### Hito 4 — Renombrado mixto

- Cada tarjeta tiene **Renombrar**: base editable y extensión fija al lado.
- Sugerencias de `renameSuggestions` como chips que rellenan el campo, que
  sigue siendo editable. **Aceptar**, **Cancelar** y **Restaurar nombre
  original** (conserva la extensión actual).
- Al abrir el editor se enfoca el campo y se desplaza al centro para que el
  teclado no tape las acciones.
- `WorkFile` conserva `originalName` y agrega `baseName`, `nameExtension` y
  `nameOrigin` (`original | manual | auto`). `finalNameOf(file)` es la única
  derivación del nombre final; el nombre no se guarda.
- `splitFileName`, `sanitizeBaseName`, `validateBaseName` (vacío, caracteres
  inválidos, controles, punto final, máximo 120) y `findNameCollisions`
  (comparación sin distinguir mayúsculas sobre todos los archivos).
- Las colisiones solo advertían en el Hito 4; desde el Hito 8 **bloquean** la
  generación del ZIP (ver decisión 18). `nextAvailableBaseName` ofrece `(2)`,
  `(3)`… cuando el usuario lo pide.
- Verificación: 87 pruebas en 7 archivos; build y lint limpios.

### Hito 5 — Lectura de XML (CFDI)

- Al asignar un archivo a un documento con `isCfdiSource: true` se lee con
  `file.text()`; los demás archivos no se leen.
- Panel **Datos del XML** con **sufijo del UUID** destacado, UUID completo, RFC
  Emisor y RFC Receptor, cada uno con botón de copiar.
- `parseCfdi` es puro, usa `DOMParser` y resuelve nodos por
  namespace/`localName` (no por prefijo). Nunca lanza excepciones.
- Orden de validación: XML vacío → error de parseo → sin Comprobante → sin
  Timbre Fiscal Digital → UUID vacío. El UUID es imprescindible; los RFC
  faltantes solo advierten.
- `uuidSuffix` = parte posterior al último guion; si no hay guion se usa el UUID
  completo y se advierte. Varios timbres: se usa el primero con aviso.
- Varios XML: se usa el primero **asignado** según `assignmentOrder`.
- `renderTemplate` deja literal la variable sin valor; `renderZipFileName` sanea
  el nombre y agrega `.zip`. Sin XML se usa `paquete.zip` con aviso.
- `useClipboard` usa la Clipboard API con respaldo de `textarea` +
  `execCommand('copy')`.
- `happy-dom` se agregó solo como devDependency y solo para las pruebas de CFDI,
  store y portapapeles; no entra al bundle.
- Verificación: 130 pruebas en 11 archivos; build y lint limpios.

### Hito 6 — Conversión imagen → PDF

- **Convertir a PDF** por archivo JPEG/PNG (48 px), una conversión a la vez.
  HEIC/HEIF y otros formatos no se convierten y muestran aviso.
- Al terminar, el `WorkFile` se reemplaza por el PDF: cambian `file`, `mimeType`,
  `size`, `extension`, `kind` y `nameExtension`; se conservan `slotKey`,
  `baseName`, `nameOrigin` y `originalName`. Se revoca el URL anterior.
- **Deshacer conversión** restaura el original (archivo, MIME, tamaño,
  extensión, tipo, `nameExtension`, `isHeic`) y revoca el URL del PDF.
- Lógica pura en `services/imageToPdf.ts`: `computeTargetSize` reduce sin
  ampliar y `computePagePlacement` usa A4 vertical u horizontal, margen de
  24 pt y centrado sin deformar.
- Constantes en `config/imageToPdf.ts`: `MAX_LONG_EDGE = 2000`,
  `JPEG_QUALITY = 0.8` y medidas A4.
- El adaptador usa `createImageBitmap(..., { imageOrientation: 'from-image' })`,
  pinta fondo blanco (PNG transparente), exporta JPEG y libera bitmap/canvas.
  Se recomprime siempre para fijar la orientación EXIF.
- **pdf-lib 1.17.1** es la única dependencia nueva, con `import()` dinámico.
- Verificación: 156 pruebas en 12 archivos; bundle inicial 134.27 kB y chunk de
  pdf-lib 428.46 kB; build y lint limpios.

### Hito 7 — Correo editable

- **Para** y **CC** precargados como chips con botón de quitar de 44 × 44 px.
  Se agregan con Enter, coma, espacio, punto y coma, al salir del campo o al
  pegar; los inválidos se quedan en el campo con mensaje y los duplicados se
  omiten.
- **Asunto** editable. Mientras no se edite a mano se deriva de la plantilla y
  del CFDI (`BARLET - ZZZZZZ`); al editarlo, `subjectEdited` evita que los
  recálculos lo sobrescriban.
- **Restaurar asunto automático** y **Restaurar destinatarios del perfil**.
- Botones de **Copiar** para Para, CC y Asunto con `CopyButton`/`useClipboard`.
- Avisos suaves si Para/CC están vacíos o si el asunto conserva variables.
- Texto fijo «Cuerpo: solo el ZIP adjunto» y **Abrir Gmail con el correo
  listo**; el ZIP se adjunta manualmente. Aviso si la URL supera ~2000
  caracteres.
- `services/emails.ts` es puro: valida, parsea separadores y
  `Nombre <correo>`, deduplica y construye el `mailto:` sin cuerpo. El store se
  reinicia con un `watch` síncrono sobre el cliente; ningún cambio de archivos,
  XML o nombres escribe en él.
- Verificación: 178 pruebas en 14 archivos; bundle inicial 142.61 kB; build y
  lint limpios.

### Hito 8 — ZIP y descarga (incluye 8.1)

- **Resumen previo** con lista final, nombre definitivo, documento asignado,
  tamaño total, nombre del ZIP y advertencias. Solo bloquean **no tener
  archivos incluidos** y las **colisiones de nombres**; cada colisión ofrece
  «Agregar sufijo (2)».
- **Inclusión por archivo** con la casilla «Incluir en el ZIP», activada por
  defecto (asignados y sin asignar). La imagen convertida no se empaqueta: va
  solo el PDF.
- **Generar ZIP** procesa de uno en uno con progreso. Usa `fflate` con
  `ZipPassThrough` (nivel 0) para PDF/JPEG/PNG y `ZipDeflate` nivel 6 para
  XML/texto; nombres en UTF-8 y fecha de `lastModified`.
- **Descargar ZIP** siempre disponible (genera primero si hace falta) con
  `<a download>` + `URL.createObjectURL` y `revokeObjectURL` diferido.
- **Barra fija inferior** con Generar → Descargar → Abrir Gmail con el correo
  listo, con área segura.
- **ZIP desactualizado** por firma FNV-1a de 32 bits sobre el nombre del ZIP y
  las líneas ordenadas `nombre\0tamaño` de las entradas incluidas. Cambios de
  archivos, nombres, inclusión, XML, cliente o nombre del ZIP pasan el estado a
  `stale`. **Deshacer conversión** sigue disponible y deja el ZIP obsoleto.
- **Empezar de nuevo** (con confirmación) vacía archivos, checklist, CFDI,
  correo y ZIP, revoca los URLs y conserva el cliente.
- `services/zipPlan.ts` es puro y devuelve
  `{ entries, totalSize, zipName, warnings, blockers, collisions }`.
- **8.1:** se retiró por completo el botón **Compartir** y
  `services/share.ts` porque Chrome en Android no compartía ZIP con la Web
  Share API (hipótesis respaldada por la prueba del usuario en el A33). El flujo
  vigente es **Generar → Descargar → Abrir Gmail con el correo listo → adjuntar
  el ZIP manualmente**. No se debe reintroducir `navigator.share` sin una prueba
  real que lo justifique.
- Verificación tras 8.1: 203 pruebas en 17 archivos; bundle inicial 157.26 kB;
  build y lint limpios.
- **Verificado por el usuario en el Galaxy A33 (reporte manual, 9 de noviembre
  de 2026):** generar/descargar el ZIP y **Abrir Gmail con Para, CC y asunto**
  funcionan (flujo implementado desde el Hito 8).

## 4. Hito 9 — Emparejamiento OC ↔ remisión

**Fecha:** 7 de noviembre de 2026. **Commit del código:** `793a03e`.

### Resultado funcional

- **Genérico y dirigido por el JSON**: se activa solo si un documento declara
  `pairsWith` y `autoRenameTemplate`. Hoy lo usa OSSA (remisiones → OC); los
  demás perfiles no cambian.
- En la tarjeta origen aparece **«Emparejar con: Órdenes de compra»**, con las
  opciones del documento destino (ícono y nombre final) y una miniatura. Se
  puede volver a **Sin emparejar**. En el panel, las miniaturas abren la vista
  previa existente.
- El panel **Emparejamiento de documentos** agrupa cada OC con sus remisiones,
  lista los archivos sin pareja, muestra los conteos y avisa si no coinciden.
  Nunca bloquea. **«Emparejar por orden de carga»** confirma y solo completa
  parejas libres, sin sobrescribir las existentes.
- Nombre automático: `Remision {base de la OC}` + la extensión **final** de la
  remisión (`.pdf` si se convirtió). Se actualiza al renombrar la OC. Varias
  remisiones sobre una OC reciben `(2)`, `(3)`… según el orden de
  emparejamiento, y se recalculan al desemparejar.
- **Renombrar a mano** o **restaurar el nombre original** conserva la pareja
  pero deja de seguir a la OC; la tarjeta lo avisa y ofrece **«Usar nombre
  automático»**. Desemparejar, desasignar, reasignar o quitar la OC/remisión
  limpia la pareja y vuelve a la base propia; una pareja huérfana se ignora con
  aviso.
- El **resumen y el ZIP** usan el nombre automático visible y suman los avisos
  de emparejamiento. El emparejamiento invalida el ZIP (`stale`); las
  **colisiones siguen bloqueando** la generación.

### Archivos

Nuevos en `793a03e`: `src/services/pairing.ts` y su prueba, `src/stores/pairing.ts`
y su prueba, `src/components/PairingPanel.vue` y `src/types/pairing.ts`.

Modificados: `src/types/workspace.ts` (`pairedWithFileId`, `pairingOrder`),
`src/stores/workspace.ts` (asignación, quitar, renombrar y sufijos),
`src/services/naming.ts` (`finalNameOf` acepta base automática),
`src/services/zipPlan.ts` (+`pairingWarnings`), `src/stores/zip.ts`,
`FileCard.vue`, `WorkspacePanel.vue`, `SlotItem.vue`, `ImagePreview.vue`,
`ZipSummary.vue`, `App.vue`, `main.css`, `zipPlan.test.ts` y `zip.test.ts`.

### Modelo y decisiones

- **El nombre automático se deriva, no se guarda**: `finalNameOf(file,
  autoBaseName?)` sigue siendo la única derivación; el `WorkFile` solo gana
  `pairedWithFileId` y `pairingOrder`. La base propia no se sobrescribe.
- `services/pairing.ts` es puro (`buildPairingPlan`, `canPairWith`,
  `planPairByOrder`) y devuelve grupos, nombres, sufijos, truncado, parejas
  inválidas y avisos. `stores/pairing.ts` une `session` con `workspace` y delega
  en `workspace.setPairing`; `assignFile`/`removeFile` limpian parejas.
- El sufijo se agrega después de renderizar la plantilla; el truncado recorta
  solo la parte de la OC y avisa. `workspace.addSuffixToName` acepta base y
  nombres ocupados visibles, así que resuelve también nombres automáticos.
- UI mobile-first con desplegables nativos y botones de 44 px. Sin dependencias
  nuevas.

### Verificación

- `npm run test:run`: **19 archivos, 231 pruebas en verde** (28 nuevas: 14 del
  servicio, 11 del store, 2 del store de ZIP y 1 del plan).
- `npm run build`: **sin errores**; bundle inicial **175.46 kB** (gzip 59.95 kB)
  frente a 157.26 kB del Hito 8.1 (+18.20 kB; gzip +4.72 kB). `fflate`
  (11.30 kB) y pdf-lib (428.46 kB) no cambian; la PWA precacheó 18 entradas.
- `npm run lint`: **sin hallazgos**.
- Revisión a 360 px y prueba en el Galaxy A33 con 8 OCs y 8 remisiones:
  **Verificado por el usuario en el Galaxy A33 (reporte manual, 9 de noviembre
  de 2026):** el emparejamiento OC ↔ remisión funciona. La legibilidad a 360 px
  con 8 + 8 archivos no se midió desde el repositorio.

## 5. Hito 10 — Ayuda SAT para JRC

**Fecha:** 7 de noviembre de 2026. **Commit del código:** `b950eff`.

### Resultado funcional

- `SatHelper.vue` solo aparece con `showSatHelper: true` (hoy, JRC) y se coloca
  después de **Datos del XML**: primero se copian los datos y luego se asigna el
  PDF del SAT en el checklist. Los demás perfiles no cambian.
- **Abrir portal del SAT** abre
  `https://verificacfdi.facturaelectronica.sat.gob.mx/` en otra pestaña
  (`target="_blank"`, `rel="noopener noreferrer"`). Si `satVerifyUrl` no es una
  URL https válida, el botón se oculta y se muestra un aviso.
- **Folio fiscal (UUID)**, **RFC Emisor** y **RFC Receptor** salen del store
  `cfdi` y usan `CopyButton`/`useClipboard`. Un RFC ausente se muestra como
  «No disponible» sin botón. Sin XML se avisa y los botones quedan
  deshabilitados; el portal sigue disponible.
- Guía de cuatro pasos: copiar los datos (o usar la pestaña «Consulta por
  archivo XML»), abrir el portal y resolver el captcha, guardar el PDF
  (sugerencia de menús) y subirlo al documento de verificación.
- Sin iframe, scraping, captcha automático ni prellenado por URL. Cambiar de
  cliente, «Empezar de nuevo» o quitar el XML actualiza todo desde los stores.

### Archivos

Nuevos: `src/types/satHelper.ts`, `src/services/satHelper.ts` y su prueba
(11 pruebas), `src/components/SatHelper.vue`. Modificados: `src/App.vue` y
`src/assets/styles/main.css`. Sin dependencias nuevas.

### Decisiones

- `buildSatHelperState(client, config, cfdi)` es puro y devuelve visibilidad,
  URL válida o `null`, aviso, campos con valor o `null`, aviso sin XML y pasos.
- La URL se valida con `new URL` exigiendo `https:` y host; se conserva el texto
  configurado. El paso final busca el documento por `verificacion` o por una
  etiqueta con «verificación», con texto genérico si no existe.
- La UI reutiliza los estilos de campos del panel CFDI y `CopyButton`; no se
  duplica la lógica de portapapeles.

### Verificación

- `npm run test:run`: **20 archivos, 242 pruebas en verde** (11 nuevas).
- `npm run build`: **sin errores**; bundle inicial **178.87 kB** (gzip 61.03 kB),
  frente a 175.46 kB del Hito 9 (+3.41 kB; gzip +1.08 kB). PWA: 18 entradas.
- `npm run lint`: **sin hallazgos**. `npm run preview -- --port 4182`: HTTP 200.
- **Verificado por el usuario en el Galaxy A33 (reporte manual, 9 de noviembre
  de 2026):** el enlace al portal, los datos copiables y la asignación del PDF
  del SAT funcionan. El flujo real en el portal del SAT (captcha y descarga)
  sigue **No verificado** desde el repositorio.

## 6. Hito 11 — PWA, robustez móvil y documentación

**Fecha:** 7 de noviembre de 2026. **Commit del código:** `dd5e094`.

### Resultado funcional

#### Actualización de la PWA sin recargas sorpresivas

- `registerType: 'prompt'` con `skipWaiting: false` y `clientsClaim: false`: una
  versión nueva **nunca recarga la pestaña por su cuenta**. Como no hay
  persistencia, una recarga automática borraría el trabajo en curso.
- `useRegisterSW` (`virtual:pwa-register/vue`) avisa con un panel no bloqueante:
  **«Hay una versión nueva. Actualiza cuando termines tu envío.»** con
  **Actualizar ahora** y **Después**. «Después» oculta el aviso sin actualizar.
- Si hay archivos o marcas manuales, **Actualizar ahora** pide confirmación
  nativa antes de aplicar la actualización.
- Se busca versión nueva al registrarse el service worker, al volver la app a
  primer plano y cada hora; hay un intervalo mínimo de 5 minutos entre
  comprobaciones. Si no hay conexión, se omite sin error. Nada de esto recarga
  ni interrumpe.
- `onOfflineReady` muestra **«Lista para funcionar sin conexión.»** con botón
  **Cerrar**; también es descartable.

#### Precache y despliegue

- `globPatterns: ['**/*.{js,css,html}']` incluye **todos** los JS del build,
  también los chunks dinámicos de `pdf-lib` y `fflate`, con
  `maximumFileSizeToCacheInBytes: 5 MiB` para que pdf-lib no quede fuera.
- Verificado en `dist/sw.js`: 12 entradas, incluidas `assets/es-Cpn2QuqF.js` y
  `assets/browser-BRcLThYK.js`.
- Manifest revisado: `id`, `start_url` y `scope` relativos (`./`), `lang`,
  `dir`, `display`, orientación, colores, categorías,
  `prefer_related_applications: false` e íconos `any`/`maskable`.
- `index.html` con `color-scheme`, metadatos de app móvil/Apple y rutas
  **relativas** para favicon y apple-touch-icon.
- Despliegue objetivo **Vercel en la raíz** (`base: '/'`); se conserva
  `VITE_BASE_PATH` para GitHub Pages u otra subruta.

#### Protección contra pérdida accidental

- `beforeunload` se registra **solo mientras hay archivos** y se retira al
  quitar el último o con «Empezar de nuevo». Las marcas manuales no activan el
  aviso: se prioriza no molestar cuando no hay archivos.
- Limitación documentada: Chrome en Android puede ignorar el texto y a veces el
  diálogo; es una red de seguridad, no una garantía.
- `workspace.reset()` ahora también limpia `convertingFileId` y reinicia la
  secuencia de asignación, además de parejas y errores de conversión.

#### Errores globales

- `app.config.errorHandler` y listeners de `error` y `unhandledrejection`
  muestran **«Algo falló. Tu trabajo sigue en pantalla si puedes continuar.»**
  en un aviso descartable que se oculta solo a los 12 segundos.
- El detalle real se registra **solo en la consola** (`console.error`); no se
  envía a ningún servidor.
- `describeGlobalError` normaliza `Error`, cadenas y valores desconocidos.

#### Object URLs, vista previa y robustez móvil

- Las vistas previas se cierran cuando el archivo desaparece o cambia el
  cliente, para no mostrar un object URL ya revocado.
- La descarga del ZIP revoca la URL en `finally` y retira el `<a>` aunque falle
  el clic.
- CSS: `overflow-x: hidden`; inputs y textareas a **16 px** para evitar el zoom
  automático de Chrome Android; `scroll-margin-block: 32vh` para que el teclado
  no tape campos; barra fija con **170 px** de padding inferior en móvil y
  **96 px** desde 480 px, más `env(safe-area-inset-bottom)`; `100dvh` y safe
  areas ya existentes; objetivos táctiles de 44 px; badge `--optional`.
- Auditoría de accesibilidad básica: `role="status"`/`aria-live` en avisos
  informativos, `role="alert"` en el error global, etiquetas y botones con texto
  visible. No se rediseñaron pantallas.

#### Documentación

- `README.md` reescrito: uso, privacidad, `clients.json`, instalación en
  Android, despliegue en Vercel y subrutas, problemas conocidos y limitaciones.
- `AGENTS.md` actualizado: nota de estado (hitos 1–11 completos,
  `PROGRESS.md` manda) y HEIC/HEIF sin decodificador.
- Este documento comprimido, con resumen de los hitos 1–8 y detalle de 9–11.

### Archivos

Nuevos: `src/services/pwa.ts`, `src/services/workLoss.ts`,
`src/services/globalErrors.ts`, `src/stores/notices.ts`,
`src/composables/usePwaUpdate.ts`, `src/composables/useWorkGuard.ts`,
`src/components/PwaUpdateNotice.vue`, `src/components/GlobalErrorNotice.vue` y
sus pruebas (`pwa.test.ts`, `workLoss.test.ts`, `globalErrors.test.ts`).

Modificados: `vite.config.ts`, `index.html`, `src/main.ts`, `src/App.vue`,
`src/assets/styles/main.css`, `src/stores/workspace.ts`,
`src/components/WorkspacePanel.vue`, `src/components/PairingPanel.vue`,
`src/components/ZipActions.vue`, `README.md` y `AGENTS.md`.

### Decisiones

- **Modo `prompt`, no `autoUpdate`**: la actualización es una acción explícita
  del usuario. Se descartó recargar automáticamente porque el trabajo vive solo
  en memoria.
- **Avisos globales fijos arriba**, fuera del flujo del wizard, con
  `pointer-events: none` en el contenedor y `auto` en cada aviso para no bloquear
  la pantalla.
- **`useRegisterSW`** es la única integración con el service worker; no se
  escribe un registro manual. La comprobación periódica usa
  `registration.update()`.
- **Intervalos en constantes puras** (`UPDATE_CHECK_INTERVAL_MS = 1 h`,
  `MIN_UPDATE_CHECK_GAP_MS = 5 min`) para poder probarlos sin navegador.
- **El aviso de cierre solo cuenta archivos**, no marcas: un checklist marcado
  sin archivos no vale la pena bloquear una recarga en móvil.
- **Errores: mensaje único y corto, detalle en consola**. No se agregó telemetría
  ni servicios externos.
- **Precache amplio de JS**: el costo de descargar pdf-lib/fflate una vez se
  acepta para que la conversión y el ZIP funcionen sin conexión.
- **Sin dependencias nuevas**: todo se resolvió con APIs del navegador y Vue.

### Verificación

- `npm run test:run`: **23 archivos, 251 pruebas en verde** (9 nuevas: 5 de
  `workLoss`, 2 de `pwa` y 2 de `globalErrors`).
- `npm run lint`: **sin hallazgos**.
- `npm run build`: **sin errores**; bundle inicial `index-BBBbc2DW.js`
  **184.60 kB** (gzip 63.02 kB), CSS 26.93 kB (gzip 5.06 kB), pdf-lib
  `es-Cpn2QuqF.js` 428.46 kB (gzip 178.44 kB), fflate `browser-BRcLThYK.js`
  11.30 kB (gzip 5.17 kB) y `workbox-window` 5.65 kB.
- Precache: **12 entradas, 642.79 KiB**; `dist/sw.js` y
  `dist/workbox-2fbc6a65.js` generados. Confirmado que los dos chunks dinámicos
  están en el precache.
- Revisión a 360 px, instalación real de la PWA, actualización en Vercel,
  funcionamiento sin conexión en el dispositivo, conversión HEIC y flujo real
  del SAT: **No verificado** desde el repositorio.

## 7. Hito 12A — Pantalla principal compacta y paneles

**Fecha:** 8 de noviembre de 2026. **Rama:** `ui-refactor`, fusionada a `main`
en el merge `4516d6c`. **Commit del código:** `4d00805`.

### Resultado funcional

- La pantalla única tipo wizard se convirtió en una **pantalla principal corta**:
  encabezado compacto (nombre, selector de cliente y **Menú**), franja de
  progreso de una línea, acciones **Agregar archivos** / **Tomar foto**, lista de
  archivos agrupada como antes y fila de chips de herramientas.
- Los detalles operativos se movieron a **paneles reutilizables tipo hoja
  inferior** (`BottomSheet`): **Documentos**, **Correo**, **Datos del XML** o
  **XML y SAT**, **Resumen del ZIP**, **Emparejar** (solo con `pairsWith`) y
  **Menú**. La barra fija conserva **Generar/Descargar ZIP**, **Abrir Gmail** y
  una línea de estado.
- Los chips resumen `Para N · CC N`, el XML faltante, los documentos listos y los
  bloqueos/advertencias del ZIP con insignias roja/ámbar. Un aviso crítico de una
  línea con **Revisar** abre el resumen cuando el ZIP está bloqueado.
- **XML y SAT** se combinó en un solo panel para JRC; `SatHelper` oculta sus
  campos de UUID/RFC (`showFields=false`) porque `CfdiInfoPanel` ya los muestra.
- **Menú**: Empezar de nuevo (misma confirmación nativa), avisos de configuración
  con contador, versión + **Buscar actualización** y **Cómo se usa** en 5 pasos.
- El **botón Atrás de Android** cierra el panel abierto mediante una entrada de
  historial propia; `Escape`, el scrim y **Cerrar** también cierran. Solo hay un
  panel a la vez, el fondo no hace scroll y el foco vuelve al disparador.
- Los borradores del correo se conservan al cambiar de panel (`BottomSheet` usa
  `v-show`, no desmonta). Al cambiar de cliente se cierran los paneles;
  **Empezar de nuevo** reinicia también el estado visual.

### Archivos

Nuevos: `src/services/uiSummary.ts` y su prueba (19 pruebas), `src/stores/ui.ts`,
`src/composables/usePanelHistoryGuard.ts`,
`src/composables/usePwaUpdateContext.ts`, `src/components/BottomSheet.vue`,
`ProgressStrip.vue`, `ToolChips.vue` y `AppMenu.vue`. Documentación:
`docs/UI-MIGRACION.md` (inventario elemento por elemento).

Modificados: `src/App.vue`, `src/components/ClientSelect.vue`,
`WorkspacePanel.vue`, `ZipActions.vue`, `SatHelper.vue`,
`PwaUpdateNotice.vue`, `src/assets/styles/main.css` e `index.html`. Sin cambios
en `src/services`/`src/stores` existentes, `clients.json`, `mailto:`, PWA ni
reglas de negocio.

### Decisiones

- **Servicio puro para la pantalla**: `services/uiSummary.ts` calcula franja,
  chips, aviso crítico y línea de estado; no conoce clientes ni muta estado.
- **Un panel a la vez** con estado visual no persistido en `stores/ui.ts`; una
  sola entrada de historial (`__packeriumPanel`) y bloqueo compartido del scroll
  del `body`.
- **Contenido montado con `v-show`** para no perder borradores ni estado local al
  abrir y cerrar; solo el panel XML/SAT se elige con `v-if` según el perfil.
- **Una sola instancia de PWA** (`provide`/`inject`) para que el Menú y el aviso
  compartan la comprobación de actualización.
- **Sin dependencias nuevas ni frameworks de UI**; se conservan las variables
  CSS y el enfoque mobile-first. `interactive-widget=resizes-content` en el
  viewport ayuda a que el teclado no tape el panel.

### Verificación

- `npm run test:run`: **24 archivos, 270 pruebas en verde** (251 existentes
  intactas + 19 nuevas de `uiSummary`).
- `npm run lint`: **sin hallazgos**.
- `npm run build`: **sin errores**; bundle inicial `index-BNc4mwAK.js`
  **192.74 kB** (gzip 65.20 kB) frente a 184.60 kB del Hito 11 (+8.14 kB), CSS
  **31.41 kB** (gzip 5.75 kB), pdf-lib 428.46 kB y fflate 11.30 kB. Precache:
  **12 entradas, 655.14 KiB**.
- Pantallas de los 4 perfiles (Ledesma, OSSA con Emparejar, Dicom y JRC con XML
  y SAT): **Verificado por el usuario en el Galaxy A33 (reporte manual, 9 de
  noviembre de 2026)**: los paneles tipo hoja, el menú y los chips funcionan. El
  gesto Atrás, el teclado dentro del panel y la altura real a 92 dvh quedan **No
  verificados** desde el repositorio.

## 8. Hito 12B — Tarjetas compactas y auditoría de repeticiones

**Fecha:** 9 de noviembre de 2026. **Rama:** `ui-refactor`, fusionada a `main`
en el merge `4516d6c`. **Commit del código:** `a20247e`.

### Resultado funcional

- **Tarjeta de archivo compacta**: miniatura o ícono de 48–56 px, nombre final
  con recorte a dos líneas y nombre completo disponible (`title`), tamaño y
  selector **¿Qué documento es?**. Los objetivos táctiles siguen en ≥44 px.
- **Acciones siempre visibles**: **Renombrar** y, solo para JPEG/PNG,
  **Convertir a PDF**; si ya se convirtió, **Deshacer conversión**. El editor de
  renombrado sigue siendo inline y conserva foco, scroll y chips.
- **Más opciones (⋯)** agrupa lo secundario: incluir en el ZIP, abrir archivo,
  restaurar nombre original, usar nombre automático, agregar sufijo `(2)` y
  quitar archivo con confirmación. El botón expone `aria-expanded` y
  `aria-controls`.
- **Insignias cortas** únicamente: `Sin asignar`, `Convertido a PDF`,
  `Nombre repetido`, `Nombre automático (2)` y `HEIC: sin vista previa`; se
  calculan en una función pura.
- **Agrupación por documento**: la lista muestra **Sin asignar** y un grupo por
  cada documento con archivos, en el orden del perfil. Desaparece el encabezado
  genérico **Asignados**. En el panel **Documentos**, los slots muestran solo
  íconos de tipo y conteos, sin repetir nombres finales.
- **Estados vacíos** reutilizables (`EmptyState`): «Elige un cliente para
  empezar» y «Agrega tus archivos para empezar».
- **Auditoría de repeticiones**: las advertencias completas viven solo en el
  **Resumen del ZIP**; los nombres finales, en la tarjeta y el resumen; el
  UUID/RFC, solo en **Datos del XML**; el estado del ZIP, solo en la barra fija;
  el progreso, en la franja y el panel **Documentos**; el correo, en su panel.
  Se retiraron títulos `<h2>` duplicados dentro de los paneles (el encabezado de
  la hoja ya los muestra) y el contador repetido del resumen.

### Archivos

Nuevos: `src/components/EmptyState.vue` y
`src/services/uiSummary.fileCard.test.ts` (13 pruebas).

Modificados: `src/components/FileCard.vue`, `WorkspacePanel.vue`, `SlotItem.vue`,
`App.vue`, `ZipSummary.vue`, `EmailForm.vue`, `CfdiInfoPanel.vue`,
`PairingPanel.vue`, `SlotChecklist.vue`, `src/services/uiSummary.ts` y
`src/assets/styles/main.css`. Sin cambios en `src/stores`, `clients.json`,
`mailto:`, reglas de negocio ni dependencias.

### Decisiones

- **Insignias puras**: `buildFileBadges` y `buildPairingNameNote` viven en
  `services/uiSummary.ts` y se prueban sin montar componentes.
- **Una sola fuente por dato**: cada dato se muestra donde se usa. La única
  excepción intencional es el panel **Emparejar**, que conserva nombres y avisos
  porque son necesarios para emparejar.
- El texto de error de conversión permanece en la tarjeta porque es accionable;
  el resto de avisos solo se resume en el ZIP.

### Verificación

- `npm run test:run`: **25 archivos, 283 pruebas en verde** (270 existentes
  intactas + 13 nuevas).
- `npm run lint`: **sin hallazgos**.
- `npm run build`: **sin errores**; bundle inicial `index-UUOm8CQh.js`
  **193.02 kB** (gzip 65.44 kB), CSS **32.43 kB** (gzip 5.96 kB), pdf-lib
  428.46 kB, fflate 11.30 kB. Precache: **12 entradas, 656.42 KiB**.
- Tarjetas compactas: **Verificado por el usuario en el Galaxy A33 (reporte
  manual, 9 de noviembre de 2026)**: las tarjetas compactas del 12B funcionan.
  La legibilidad a 360 px con 8–10 tarjetas, el scroll con **Más opciones**
  abierto, los toques accidentales y el teclado en el Galaxy A33 quedan **No
  verificados** desde el repositorio.

## 9. Hito 13 — Auto-asignación de XML y factura por UUID

**Fecha:** 10 de noviembre de 2026. **Rama:** `docs-pulido` (aún no fusionada a
`main`). **Commit del código:** `6fb1454`.

### Resultado funcional

- Al agregar archivos, si hay un **XML sin asignar** y el perfil tiene un
  documento con `isCfdiSource`, la app lo asigna a ese slot. Si el destino ya
  tiene un XML, el nuevo queda **sin asignar** y se avisa; nunca se reemplaza.
- Cuando el CFDI ya está leído, la app busca un **PDF sin asignar** cuyo nombre
  original (sin extensión, recortando espacios y sin distinguir mayúsculas)
  coincida con el **UUID completo**. Solo asigna el primero; si hay varios,
  avisa. Solo aplica al documento con `matchCfdiUuid: true`.
- Funciona **sin importar el orden**: el PDF puede llegar antes, después o en el
  mismo lote que el XML. Un `watch` sobre el UUID completa la evaluación cuando
  la lectura asíncrona del CFDI termina.
- **Nunca sobrescribe** una asignación existente. Si el usuario desasigna o
  reasigna a mano un archivo que había sido auto-asignado, se marca
  `autoAssignOptOut` y la app no vuelve a tocarlo. La marca se limpia al quitar
  el archivo o al reiniciar/cambiar de cliente.
- Avisos **no bloqueantes** en `.app-notices` con `role="status"`: uno por
  evento, descartable y con cierre automático a los 8 segundos. La tarjeta
  muestra la insignia corta **Auto**. No hay panel, chip ni botón nuevos.
- Los cuatro perfiles marcan su documento **Factura** con `matchCfdiUuid: true`.
  No se modificaron correos, asuntos ni otras reglas de negocio.

### Archivos

Nuevos: `src/services/autoAssign.ts` (detección, normalización y planes puros),
`src/stores/autoAssign.ts` (orquestación), `src/components/AppNotice.vue`,
`src/services/autoAssign.test.ts` (19 pruebas) y `src/stores/autoAssign.test.ts`
(8 pruebas).

Modificados: `src/stores/workspace.ts` y `src/types/workspace.ts` (opt-out y
`autoAssigned`), `src/services/workspace.ts` (valores iniciales),
`src/services/validation.ts` y su prueba (7 pruebas nuevas),
`src/services/clients.ts` y `src/types/client.ts` (`matchCfdiUuid`),
`src/stores/notices.ts` (avisos informativos), `src/components/FileCard.vue`,
`src/components/WorkspacePanel.vue`, `src/App.vue`, `src/services/uiSummary.ts`
y su prueba de tarjeta (insignia **Auto**), y `src/data/clients.json` (solo
`matchCfdiUuid`). Sin dependencias nuevas.

### Modelo de datos y reglas

- `WorkFile.autoAssigned` indica que la asignación la hizo la app;
  `WorkFile.autoAssignOptOut` recuerda que el usuario la deshizo a mano.
- `assignFile(id, slotKey, origin = 'manual')` recibe `'auto'` solo desde el
  store de auto-asignación. La asignación manual de un archivo auto-asignado
  activa el opt-out.
- `DocumentDefinition.matchCfdiUuid` es opcional. La validación exige **máximo
  un documento por cliente**, de tipo `pdf` y `multiple: false`; si se omite
  `kind`, se infiere `pdf`. Si el cliente no tiene `isCfdiSource`, solo advierte.
  `resolveClient` normaliza el campo a booleano.
- XML por extensión `.xml` (sin distinguir mayúsculas) o MIME
  `application/xml` / `text/xml`. PDF por extensión, `kind: 'pdf'` o MIME
  `application/pdf`.
- La comparación de nombres es **igualdad estricta** entre la base del nombre
  original normalizada y el UUID normalizado; no se usan prefijos ni
  coincidencias parciales.
- Todo vive en memoria: no hay persistencia nueva.

### Decisiones

- **Servicio puro + store orquestador**: `services/autoAssign.ts` decide y
  `stores/autoAssign.ts` aplica con `workspace.assignFile`, sin una segunda ruta
  de asignación.
- **Disparo en dos puntos**: `WorkspacePanel.handleFiles` llama al store después
  de `addFiles`, y el `watch` del UUID cubre la lectura asíncrona del CFDI. Unas
  banderas por lote evitan avisos duplicados.
- **Avisos en el store existente**: `notices.notify` es independiente del error
  global; ambos comparten `.app-notices` y no tapan la barra fija ni los paneles.
- La app **no vuelve a parsear** el XML: reutiliza el UUID que ya expone
  `stores/cfdi.ts`. Un XML mal formado no asigna factura y conserva su aviso
  propio.

### Verificación

- `npm run test:run`: **27 archivos, 318 pruebas en verde** (283 existentes
  intactas + 35 nuevas: 19 del servicio, 8 del store, 7 de validación y 1 de la
  insignia).
- `npm run lint`: **sin hallazgos**.
- `npm run build`: **sin errores**; bundle inicial `index-BFNn2mPU.js`
  **197.78 kB** (gzip 66.91 kB), CSS **32.43 kB** (gzip 5.96 kB), pdf-lib
  428.46 kB, fflate 11.30 kB y `workbox-window` 5.65 kB. Precache: **12
  entradas, 661.06 KiB**.
- Los escenarios de orden (PDF antes/después/mismo lote), segundo XML, varios
  PDF coincidentes, opt-out, idempotencia y reinicio están cubiertos por
  pruebas con un CFDI ficticio; no se usan correos ni documentos reales.
- El comportamiento real en el **Galaxy A33** con archivos y nombres de CFDI
  reales queda **No verificado** desde el repositorio.

## 10. Decisiones técnicas vigentes

Estas convenciones deben respetarse en cambios futuros:

1. **Mobile-first estricto**: diseñar para 360–412 px; escritorio solo debe
   mantenerse usable. Objetivos táctiles de al menos 44 px (el checklist usa
   48 px para − / + y conserva un renglón amplio; las tarjetas de archivo usan
   botones de 44–54 px).
2. **Pantalla principal compacta + paneles tipo hoja inferior**: la pantalla
   principal conserva encabezado, progreso, carga de archivos, lista, chips y
   barra fija; los detalles viven en paneles (`BottomSheet`) de una sola columna.
   Sin tablas ni arrastrar y soltar. Sin scroll horizontal.
3. **CSS propio con variables** (claro/oscuro), sin framework de UI.
4. **Vue 3 con `<script setup>` + TypeScript + Pinia**. Stores reales en
   `src/stores/`: `clients` (configuración), `session` (cliente y checklist),
   `workspace` (archivos), `cfdi`, `email`, `zip`, `pairing`, `notices` (avisos)
   y `ui` (estado visual de paneles y menú, sin datos de negocio).
5. **Lógica pura fuera de la UI**: `src/services/` no depende de Vue ni Pinia y
   devuelve estado nuevo sin mutar. Los componentes solo orquestan.
6. **Sin backend, sin base de datos y sin persistencia obligatoria**. Prioridad
   actual: cero persistencia. No usar `localStorage` como fuente de verdad.
7. **`src/data/clients.json` es la fuente de verdad de los perfiles**. Agregar
   un cliente nuevo debe requerir solo editar el JSON. La validación no lanza
   excepciones y muestra errores en español con la ruta del problema.
8. **Herencia de `defaults`** para `cc`, `subjectTemplate`, `body` y
   `zipNameTemplate`; `showSatHelper` es `false` salvo que el cliente lo active.
9. **Checklist manual y permisivo**: por defecto la app no adivina qué archivo
   es cada cosa; el usuario asigna. Hay **dos excepciones deterministas** del
   Hito 13: el **XML** se asigna al documento `isCfdiSource` cuando está libre,
   y la **factura PDF** se asigna al documento `matchCfdiUuid` cuando su nombre
   original coincide con el UUID completo. Nunca se sobrescribe una asignación
   ni se insiste tras un desasignado manual. `required` solo advierte y nunca
   bloquea el ZIP.
10. **La asignación de archivos vive en `WorkFile.slotKey`** (store
    `workspace`). `SlotEntry` conserva solo marcas manuales y su `fileId` queda
    reservado. `calculateProgress` recibe los conteos asignados y aplica
    «listo = archivos asignados + marcas manuales > 0».
11. **Los archivos no se duplican en silencio**: mismo nombre, tamaño y
    `lastModified` se omiten con aviso. Los object URLs se crean uno por
    archivo y se revocan al quitarlo, reiniciar el área o cambiar de cliente.
12. **Plantillas**: variables admitidas `{uuidSuffix}`, `{uuid}`,
    `{rfcEmisor}`, `{rfcReceptor}` y `{clientName}`; `{pairedBaseName}` solo en
    `autoRenameTemplate`. `renderTemplate` deja literal la variable sin valor y
    `renderZipFileName` sanea el nombre con `naming.ts`. El asunto editado a
    mano no se sobrescribe en recálculos posteriores.
13. **Textos visibles en español (México)**; nombres técnicos y comentarios
    internos pueden ir en inglés.
14. **PWA estática con HTTPS**. `VITE_BASE_PATH` controla la subruta de Vite y
    del manifest; por defecto la base es `/` (Vercel en la raíz). El service
    worker usa **`prompt`**: avisa y espera confirmación, nunca recarga solo.
15. **Dependencias mínimas y justificadas**. Las librerías pesadas previstas
    (`pdf-lib`, `fflate`) deben cargarse con import dinámico cuando se usen.
16. **Pruebas unitarias con Vitest para lógica pura** (validación, checklist,
    CFDI, plantillas, renombrado, colisiones, emparejamiento, pérdida de
    trabajo, PWA y errores). Usar fixtures ficticios; nunca documentos fiscales
    ni correos reales.
17. **Antes de cerrar un hito**: `npm run test:run`, `npm run build` sin errores
    y `npm run lint` limpio. Commits pequeños y descriptivos.
18. **Nombres de archivo**: `WorkFile` guarda `baseName`, `nameExtension` y
    `nameOrigin`; el nombre final **siempre** se deriva con `finalNameOf`
    (`baseName + nameExtension`) y nunca se guarda por separado. El usuario solo
    edita la base. Las colisiones se comparan **sin distinguir mayúsculas** sobre
    todos los archivos del área: se advierten en la tarjeta y **bloquean la
    generación del ZIP en el Resumen** hasta que el usuario resuelva con el
    sufijo `(2)`, `(3)`… (coherente con la decisión 31).
19. **CFDI en memoria y ligado al archivo**: `services/cfdi.ts` es puro y nunca
    lanza excepciones; resuelve nodos por namespace/`localName`. `stores/cfdi.ts`
    solo lee archivos asignados a documentos con `isCfdiSource: true`, guarda
    una entrada por `WorkFile.id` y la limpia al desasignar, quitar, reemplazar
    o cambiar de cliente. Renombrar no relee el archivo. El UUID es el dato
    imprescindible; los RFC faltantes solo advierten.
20. **Varios XML**: se usa el primero **asignado** según
    `WorkFile.assignmentOrder` y se advierte; nunca se bloquea. El orden de
    asignación se guarda en la sesión y vuelve a `null` al desasignar.
21. **Copiado reutilizable**: `composables/useClipboard.ts` usa la Clipboard API
    con respaldo de `textarea` + `execCommand('copy')` y confirma con
    «Copiado». Se reutiliza en los hitos 7 y 10 en lugar de duplicar lógica.
22. **Entorno de pruebas CFDI**: `happy-dom` es solo devDependency y se activa
    por archivo con `// @vitest-environment happy-dom`. No debe importarse desde
    el código de la app ni entrar al bundle.
23. **Conversión imagen → PDF**: la lógica pura vive en
    `services/imageToPdf.ts`; el DOM, `<canvas>` y `pdf-lib` quedan aislados en
    `services/imageToPdfBrowser.ts` detrás de dependencias inyectables. El
    store acepta un convertidor falso en pruebas.
24. **El PDF reemplaza a la imagen**: mientras hay conversión, `WorkFile.file`,
    `size`, `extension`, `kind`, `mimeType` y `nameExtension` son los del PDF.
    El original se guarda solo en `convertedFrom` para deshacer y no cuenta para
    el total ni para el ZIP.
25. **Límites y página**: `MAX_LONG_EDGE = 2000`, `JPEG_QUALITY = 0.8`, página
    A4 vertical u horizontal según la proporción, margen de 24 pt y centrado.
    Las constantes viven en `config/imageToPdf.ts`.
26. **Solo JPEG y PNG**: HEIC/HEIF y otros formatos muestran un aviso claro y no
    se convierten; no se agregan decodificadores. Una conversión a la vez.
27. **Deshacer conversión** restaura el original y está disponible **siempre**
    (deshacer deja el ZIP en estado `stale`). Restaurar el nombre original
    conserva la extensión actual (`.pdf`).
28. **Correo editable en memoria**: `services/emails.ts` es puro y
    `stores/email.ts` guarda `to`, `cc`, `subject`, `subjectEdited`, `toEdited`
    y `ccEdited`. El store se reinicia con un `watch` síncrono sobre
    `session.currentClientId`; ningún cambio de archivos, XML o nombres escribe
    en él. Sin persistencia.
29. **Asunto automático vs manual**: el automático se deriva de la plantilla y
    del CFDI actual; el manual vive en `manualSubject` y solo se muestra si
    `subjectEdited` es `true`. «Restaurar asunto automático» limpia la bandera;
    «Restaurar destinatarios del perfil» recarga `to` y `cc` del JSON.
30. **Destinatarios y `mailto:`**: el parseo acepta comas, punto y coma,
    espacios, saltos de línea y `Nombre <correo>`; deduplica sin distinguir
    mayúsculas conservando la primera forma y devuelve inválidos para que la UI
    los muestre. El `mailto:` no lleva cuerpo, usa coma entre destinatarios y
    `encodeURIComponent` para CC y asunto; sobre ~2000 caracteres solo advierte.
31. **Resumen del ZIP puro**: `services/zipPlan.ts` recibe el estado y devuelve
    `{ entries, totalSize, zipName, warnings, blockers, collisions }`. Solo
    bloquean la ausencia de archivos incluidos y las colisiones de nombres; el
    resto (checklist incompleto, correo vacío, variables sin sustituir, >25 MB,
    slot simple con varios archivos) solo advierte.
32. **`fflate` con import dinámico**: única dependencia de ejecución del Hito 8.
    Se usa la API `Zip` con `ZipPassThrough` (nivel 0) para PDF/JPEG/PNG y
    `ZipDeflate` nivel 6 para XML/texto, procesando un archivo a la vez con
    progreso. Los nombres van en UTF-8 y la fecha de entrada usa `lastModified`
    o la fecha actual.
33. **Estado del ZIP con firma**: `stores/zip.ts` usa
    `idle | generating | ready | stale | error` y guarda el `File`, la firma y
    el progreso. La firma es FNV-1a de 32 bits sobre el nombre del ZIP y las
    líneas ordenadas `nombre\0tamaño` de las entradas incluidas; si cambia
    cualquier cosa que afecte al paquete, el estado pasa a `stale`. El ZIP se
    libera al cambiar de cliente o con `reset()`. Sin persistencia.
34. **Inclusión por archivo**: `WorkFile.includedInZip` (default `true`) y
    `setFileIncluded` deciden qué entra al ZIP. Los archivos sin asignar se
    incluyen por defecto y se marcan como «Sin asignar» en el resumen.
35. **Sin Web Share API**: el Hito 8.1 retiró el botón Compartir y
    `services/share.ts` porque Chrome en Android no comparte archivos ZIP. El
    flujo es **Generar → Descargar → Abrir Gmail con el correo listo → adjuntar
    el ZIP manualmente**. No se debe reintroducir `navigator.share` sin una
    prueba real en el dispositivo que lo justifique.
36. **Empezar de nuevo**: `session.resetDelivery()`, `cfdi.reset()`,
    `email.resetFromClient()` y `zip.reset()` limpian la entrega y revocan los
    object URLs, pero conservan el cliente seleccionado. Requiere confirmación.
37. **Emparejamiento dirigido por el perfil**: solo se activa con `pairsWith` +
    `autoRenameTemplate` en el JSON; el código no conoce clientes concretos. Un
    perfil sin esos campos se comporta como antes.
38. **Nombre automático derivado**: `finalNameOf(file, autoBaseName?)` sigue
    siendo la única derivación; el `WorkFile` guarda solo `pairedWithFileId` y
    `pairingOrder`. La base propia no se sobrescribe, así que desemparejar,
    desasignar o quitar la pareja devuelve el nombre original. Renombrar a mano
    o restaurar el nombre original conserva la pareja pero desactiva el nombre
    automático; «Usar nombre automático» lo reactiva.
39. **Emparejamiento permisivo**: N órdenes y M remisiones con N ≠ M, una orden
    con varias remisiones y remisiones sin pareja son válidos. Solo se avisa.
    Los sufijos `(2)`, `(3)`… se asignan por `pairingOrder` y se recalculan al
    desemparejar. «Emparejar por orden de carga» solo completa pares libres.
40. **`services/pairing.ts` es puro** y devuelve grupos, nombres y avisos; el
    store `pairing` solo orquesta con `session`/`workspace`. Las mutaciones
    siguen viviendo en `workspace`, que limpia parejas al desasignar, reasignar
    o quitar archivos. El ZIP usa el nombre visible y recibe los avisos de
    emparejamiento; el emparejamiento invalida el ZIP y las colisiones siguen
    bloqueando.
41. **Ayuda SAT dirigida por el perfil**: `services/satHelper.ts` es puro y solo
    devuelve estado para perfiles con `showSatHelper`. Valida que
    `satVerifyUrl` sea https con host; si no, la UI oculta el botón y avisa. No
    hay iframe, scraping, captcha automático ni prellenado por URL. La ayuda
    reutiliza `CopyButton` y los estilos de campos del panel CFDI.
42. **PWA en modo `prompt`**: la app avisa de la versión nueva y espera la
    decisión del usuario. Nunca se recarga sola. Si hay archivos o marcas,
    «Actualizar ahora» pide confirmación. La comprobación de versiones ocurre al
    registrar, al volver a primer plano y cada hora, con un mínimo de 5 minutos
    entre consultas y sin error si no hay conexión.
43. **Precache de todos los JS**: `globPatterns` incluye `js`, `css` y `html`;
    `maximumFileSizeToCacheInBytes` es 5 MiB para que pdf-lib entre. Los chunks
    dinámicos deben seguir apareciendo en `dist/sw.js`; si se agrega otra
    librería pesada, verificar el precache después del build.
44. **Despliegue en la raíz por defecto**: `base: '/'` para Vercel;
    `VITE_BASE_PATH` sigue disponible para GitHub Pages u otra subruta. Las
    rutas del `index.html` son relativas y el manifest usa `./`.
45. **Aviso de cierre solo con archivos**: `useWorkGuard` registra
    `beforeunload` mientras `workspace.files.length > 0` y lo retira al quedar
    vacío o con «Empezar de nuevo». Es una red de seguridad: los navegadores
    móviles pueden ignorarlo. Las marcas manuales no lo activan.
46. **Errores globales**: `main.ts` instala `app.config.errorHandler`,
    `window.error` y `window.unhandledrejection`. La UI muestra un aviso único
    de 12 segundos («Algo falló…»), descartable; el detalle va solo a
    `console.error`. Sin telemetría ni envío de datos.
47. **Ciclo de vida de object URLs**: las vistas previas se cierran cuando el
    archivo desaparece o cambia el cliente; la descarga del ZIP revoca la URL en
    `finally`; `workspace.reset()` limpia `convertingFileId`, secuencias y
    parejas. No se usa base64.
48. **Avisos no bloqueantes**: los paneles de PWA y error global viven en
    `.app-notices`, fijos arriba, con `role="status"`/`aria-live` (informativos)
    o `role="alert"` (error). No tapan la barra de acciones, la pantalla principal
    ni los paneles.
49. **Documentación compacta**: `PROGRESS.md` resume los hitos cerrados y
    conserva decisiones, limitaciones e historial. `README.md` es la guía de uso
    y despliegue; `AGENTS.md` es el contexto de desarrollo.
50. **Estado visual sin persistencia**: `stores/ui.ts` solo guarda el panel
    abierto; no contiene datos de negocio ni se guarda en el navegador. Una
    única entrada de historial (`__packeriumPanel`) permite que Atrás cierre el
    panel; el scroll del fondo se bloquea mientras hay uno abierto.
51. **Un panel a la vez y contenido montado**: los paneles de un cliente
    permanecen montados con `v-show` para conservar borradores (correo) y estado
    local; solo el panel XML/SAT se alterna con `v-if`. El borrador del correo
    sigue reiniciándose al cambiar de cliente.
52. **Resúmenes visuales puros**: `services/uiSummary.ts` produce la franja, los
    chips, el aviso crítico y la línea de estado del ZIP. No decide bloqueos ni
    reglas: solo resume lo que ya calculan `session`, `cfdi`, `email` y `zip`.
53. **Tarjeta de archivo compacta**: miniatura de 48–56 px, nombre final a dos
    líneas con el nombre completo en `title`, tamaño y selector de documento.
    **Renombrar** y **Convertir/Deshacer** están siempre visibles; lo secundario
    vive en **Más opciones**. Ninguna acción baja de 44 px.
54. **Insignias y notas derivadas**: `buildFileBadges` y
    `buildPairingNameNote` son puras, devuelven textos cortos y se prueban sin
    montar Vue. Las advertencias completas se muestran solo en el **Resumen del
    ZIP**; el error de conversión se queda en la tarjeta porque es accionable.
55. **Un dato, una ubicación**: nombres finales en la tarjeta y el resumen; UUID
    y RFC en **Datos del XML**; estado del ZIP en la barra fija; progreso en la
    franja y **Documentos**; correo en su panel. Los paneles no repiten su
    título porque el encabezado de la hoja ya lo muestra. El panel
    **Emparejar** conserva nombres y avisos porque los necesita para emparejar.
56. **Las pruebas no dependen de valores del `clients.json` real**: no se
    comparan correos, CC ni asuntos concretos del JSON. Se usan configuraciones
    ficticias en línea o se compara de forma dinámica con el perfil cargado
    (`session.currentClient?.to ?? []`). Motivo: al agregar los correos reales al
    JSON se rompieron 3 pruebas que esperaban valores ficticios; el commit
    `31713d9` las desacopló.
57. **`clients.json` contiene correos de contacto reales de los clientes**
    (direcciones públicas de sus propios sitios o de su operación). El
    repositorio es privado y la app es de uso personal. Los documentos
    (`AGENTS.md`, `README.md`, este archivo) conservan correos ficticios como
    ejemplo. Si en el futuro se agregaran datos no públicos, habría que proteger
    el despliegue y el acceso al repositorio antes de publicarlos.
58. **En un refactor visual no se modifica la lógica de `src/services` ni de
    `src/stores`**, salvo el estado visual (`stores/ui.ts`) y las funciones puras
    de presentación (`services/uiSummary.ts`). Las pruebas existentes deben
    seguir intactas y en verde; 12A y 12B lo cumplieron (251 → 283 pruebas, sin
    cambios en las anteriores).
59. **Auto-asignación separada en servicio puro + store**: `services/autoAssign.ts`
    solo recibe archivos, documentos y UUID, y devuelve un plan
    (`assignment`, sobrantes, avisos). `stores/autoAssign.ts` aplica el plan con
    `workspace.assignFile(..., 'auto')`; no existe una segunda ruta de
    asignación. Se dispara después de `addFiles` y desde un `watch` sobre el
    UUID del CFDI para cubrir cualquier orden de carga.
60. **Opt-out explícito**: `WorkFile.autoAssigned` recuerda que la asignación fue
    de la app; `autoAssignOptOut` se activa cuando el usuario desasigna o
    reasigna a mano un archivo auto-asignado. Con opt-out la app no vuelve a
    tocar el archivo; la marca se limpia al quitarlo o reiniciar la entrega.
    Las asignaciones existentes nunca se sobrescriben.
61. **Avisos informativos no bloqueantes**: `stores/notices.ts` separa el error
    global (12 s, `role="alert"`) de los avisos informativos (8 s,
    `role="status"`, descartables). Se muestra **uno por evento** para no
    saturar la pantalla; viven en `.app-notices` y no tapan la barra fija ni los
    paneles. La tarjeta usa una insignia corta **Auto** en lugar de un panel
    nuevo.
62. **`matchCfdiUuid` es configuración, no código**: la validación exige un
    máximo de un documento por cliente, de tipo PDF y no múltiple; si falta
    `isCfdiSource`, solo advierte. La comparación es igualdad estricta entre la
    base del nombre original y el UUID, ambos recortados y en minúsculas. La app
    no reparsea el XML: usa el UUID de `stores/cfdi.ts`.

## 11. Limitaciones y pendientes conocidos

- **HEIC/HEIF** se detecta y se conserva, pero no se previsualiza ni se
  convierte; la tarjeta muestra un aviso para usar JPEG o PNG. No se agregó un
  decodificador HEIC.
- **Conversión imagen → PDF**: la UI convierte una imagen a la vez;
  `convertImagesToPdf` ya acepta un arreglo, pero juntar varias imágenes en un
  PDF queda para una fase posterior.
- **Deshacer conversión** está disponible siempre. Si se deshace después de
  generar el ZIP, el ZIP no se borra: queda `stale` y hay que regenerarlo.
- El aviso de **25 MB** es informativo: el resumen advierte cuando el total
  incluido supera ese tamaño, pero no bloquea. Gmail podría rechazar el adjunto;
  la app no lo comprueba.
- **Colisiones de nombres**: el resumen previo **bloquea** la generación hasta
  que el usuario aplique el sufijo `(2)`, `(3)`… desde el mismo resumen. Las
  tarjetas siguen advirtiendo antes de llegar al ZIP.
- **Correo editable**: Para, CC y Asunto se editan en pantalla y el asunto
  manual no se sobrescribe. El `mailto:` no adjunta el ZIP; el archivo se
  descarga y se adjunta manualmente en Gmail.
- **Ayuda SAT de JRC**: el portal se abre en una pestaña nueva y los datos se
  copian del XML; la consulta, el captcha y la descarga del PDF los hace el
  usuario. **Verificado por el usuario en el Galaxy A33 (reporte manual, 9 de
  noviembre de 2026):** el enlace, los datos copiables y la asignación del PDF
  funcionan. El captcha/portal real y la descarga siguen **No verificados**
  desde el repositorio.
- **Lectura de XML**: solo se lee el archivo asignado a un documento
  `isCfdiSource`; si el archivo no es XML o está mal formado se muestra el error
  y no se bloquea el resto del flujo.
- Los **avisos de configuración** se muestran de forma global; incluyen, por
  ejemplo, clientes con `to` vacío aunque no sea el cliente activo.
- **Emparejamiento OC ↔ remisión**: **Verificado por el usuario en el Galaxy A33
  (reporte manual, 9 de noviembre de 2026):** el emparejamiento funciona. La
  legibilidad de los desplegables y del panel a 360 px con 8 + 8 archivos no se
  midió desde el repositorio.
- **Compartir retirado**: Chrome en Android no compartía el ZIP con la Web Share
  API en el Galaxy A33. El flujo sustituto **Generar → Descargar → Abrir Gmail →
  adjuntar** está **Verificado por el usuario en el Galaxy A33 (reporte manual,
  9 de noviembre de 2026)**.
- **ZIP grande en el teléfono**: el flujo básico funciona en el A33, pero no se
  midió el rendimiento real con 8 OCs y 8 remisiones pesadas. `fflate` procesa un
  archivo a la vez, pero la memoria disponible no se verificó.
- La conversión real (canvas + pdf-lib) no se ejecutó desde el repositorio; las
  pruebas cubren la lógica pura y las transiciones del store con un convertidor
  falso. Falta probarla en el teléfono con fotos reales.
- Los archivos, sus object URLs, los datos del XML y las ediciones del correo
  **no sobreviven a una recarga** (decisión de cero persistencia). Al recargar
  hay que volver a cargarlos y escribirlos.
- **Aviso de recarga en móvil**: Chrome en Android puede ignorar el texto de
  `beforeunload` y a veces el diálogo. No sustituye a guardar el trabajo; la app
  no puede impedir el cierre.
- **Actualización de la PWA**: el aviso y la confirmación están implementados,
  pero la actualización real en Vercel y el comportamiento del aviso en el A33
  quedan **No verificados** desde el repositorio.
- **Funcionamiento sin conexión**: el precache incluye la app y los chunks
  dinámicos, pero abrir la PWA instalada sin red y generar un ZIP sin conexión
  en el dispositivo queda **No verificado**.
- **Paneles del Hito 12A en el A33**: los paneles tipo hoja, el menú y los chips
  funcionan (**Verificado por el usuario en el Galaxy A33, reporte manual, 9 de
  noviembre de 2026**). El gesto Atrás, el teclado dentro del panel y la altura
  real de 92 dvh no se midieron desde el repositorio.
  `interactive-widget=resizes-content` es una mejora progresiva.
- **Chips de herramientas**: **Verificado por el usuario en el Galaxy A33
  (reporte manual, 9 de noviembre de 2026):** los chips funcionan. El ajuste
  exacto a 360 px con etiquetas largas («Resumen del ZIP») no se midió desde el
  repositorio.
- **Estado visual de los paneles**: no se persiste (decisión); al recargar se
  vuelve a la pantalla principal.
- **Tarjetas compactas del Hito 12B**: las tarjetas funcionan en el A33
  (**Verificado por el usuario en el Galaxy A33, reporte manual, 9 de noviembre
  de 2026**), pero la legibilidad a 360 px con 8–10 tarjetas, el scroll con el
  bloque **Más opciones** abierto, los toques accidentales y el comportamiento
  del teclado no se midieron desde el repositorio.
- **Auto-asignación del Hito 13**: la lógica y los escenarios de orden están
  cubiertos por pruebas con un CFDI ficticio, pero el comportamiento en el
  **Galaxy A33** con **nombres reales de factura y UUID** queda **No
  verificado** desde el repositorio. La factura solo se asigna si el nombre
  original coincide **exactamente** con el UUID (recortado y sin distinguir
  mayúsculas); un nombre distinto la deja sin asignar y solo genera aviso. El
  XML se detecta por extensión `.xml` o MIME `application/xml`/`text/xml`; un
  archivo sin extensión y con otro MIME no se reconoce.
- **Varios XML o varios PDF coincidentes**: se asigna el primero en el orden de
  carga y se avisa; los demás quedan sin asignar. No hay desempate por contenido
  ni por fecha.
- **Pendientes de verificación en el dispositivo**: instalación real de la PWA,
  modo sin conexión, actualización real de la PWA en Vercel, rendimiento con
  8 + 8 archivos pesados, conversión de fotos reales de cámara a PDF, HEIC y
  captcha del SAT. Los flujos marcados como **Verificado por el usuario en el
  Galaxy A33** no cubren estos puntos.
- La revisión visual a 360 px de los hitos 2–11 y las pruebas en un Galaxy A33
  real quedan **No verificadas** desde el repositorio, salvo los flujos
  reportados manualmente el 9 de noviembre de 2026.
- La afirmación del Hito 1 sobre haber trabajado sin repositorio Git no se puede
  comprobar retroactivamente; solo se verificó el contenido de los commits.

## 12. Comandos útiles

```bash
npm install                  # instalar dependencias
npm run dev                  # servidor de desarrollo (http://localhost:5173)
npm run build                # type-check + build de producción en dist/
npm run preview              # servir dist/ localmente
npm run test                 # Vitest en modo watch
npm run test:run             # Vitest una sola vez
npm run lint                 # ESLint
npm run lint:fix             # ESLint con corrección automática
npm run icons                # regenerar los íconos PNG de public/
```

Comandos puntuales:

```bash
# Una sola suite
npx vitest run src/services/cfdi.test.ts
npx vitest run src/services/imageToPdf.test.ts
npx vitest run src/services/emails.test.ts
npx vitest run src/services/zipPlan.test.ts
npx vitest run src/services/zip.test.ts
npx vitest run src/services/pairing.test.ts
npx vitest run src/services/satHelper.test.ts
npx vitest run src/services/workLoss.test.ts
npx vitest run src/services/pwa.test.ts
npx vitest run src/services/globalErrors.test.ts
npx vitest run src/services/uiSummary.test.ts
npx vitest run src/services/uiSummary.fileCard.test.ts
npx vitest run src/services/autoAssign.test.ts
npx vitest run src/stores/autoAssign.test.ts

# Build para una subruta (por ejemplo GitHub Pages)
VITE_BASE_PATH=/packerium/ npm run build

# Inspeccionar el precache generado
grep -o 'assets/[^"]*' dist/sw.js

# Historial y estado
git log --oneline --stat
git status --short
```

## 13. Instrucciones de mantenimiento de este documento

Al terminar cada hito:

1. Agregar o actualizar su sección. Los hitos ya cerrados pueden quedar como
   resumen; **no borrar decisiones, limitaciones ni el historial de commits**.
2. **Registrar hashes reales**, nunca la leyenda «este commit». Si el commit de
   documentación aún no existe, usar la leyenda solo para esa fila y
   reemplazarla por el hash real en cuanto se cree.
3. **Anotar la rama y el merge** de cada bloque grande de trabajo (por ejemplo,
   `ui-refactor` fusionada a `main` en `4516d6c`).
4. **Actualizar «Verificación vigente»** de la sección 1 con los números reales
   de `npm run test:run`, `npm run lint` y `npm run build`, incluidos bundle,
   CSS, chunks y precache. Los números históricos se conservan en la sección del
   hito correspondiente.
5. **Revisar contradicciones entre decisiones** cada vez que se toca este
   archivo (por ejemplo, que la decisión 18 y la 31 digan lo mismo sobre las
   colisiones).
6. Incluir, como mínimo:
   - Fecha y commit del hito.
   - Alcance y resultado funcional.
   - Archivos nuevos y modificados (verificados contra `git show --stat`).
   - Modelo de datos, decisiones y convenciones nuevas.
   - Comandos de verificación ejecutados y su resultado.
   - Si un punto se probó en el Galaxy A33, anotarlo como **Verificado por el
     usuario en el Galaxy A33 (reporte manual, fecha)**.
7. Actualizar la tabla de **Estado actual** y el **siguiente pendiente**.
8. Mover a la sección de limitaciones los pendientes que se hayan resuelto y
   agregar los nuevos.
9. Si algo no se pudo comprobar, escribir explícitamente **No verificado**; no
   deducirlo.
10. Antes de hacer commit, ejecutar `npm run test:run`, `npm run build` y
    `npm run lint`, y anotar el resultado.
11. Hacer un commit separado, por ejemplo
    `docs: actualizar PROGRESS.md (Hito N)`.
12. No incluir documentos fiscales reales, XML reales ni correos reales en este
    documento ni en las pruebas; usar únicamente fixtures ficticios. Los correos
    reales de contacto viven solo en `src/data/clients.json`.
