# PROGRESS — Empaquetador de entregas

> Seguimiento de los hitos de `AGENTS.md` (sección 14). Última revisión:
> **7 de noviembre de 2026**, sobre la rama `main`, commit de código `b950eff`
> (Hito 10).
>
> Criterio de este documento: lo marcado como **Verificado** se comprobó en el
> repositorio, en `package.json`/`package-lock.json` o ejecutando comandos. Lo
> que no se pudo comprobar se marca como **No verificado**; no se completan
> datos por inferencia.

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
| 11 | Pulido PWA, pruebas en dispositivo, README y despliegue | **Siguiente** |

**Siguiente pendiente: Hito 11 — Pulido PWA, pruebas en dispositivo, README y
despliegue.**

### Verificación del Hito 2 (histórica)

- `npm run test:run`: **4 archivos de prueba, 36 pruebas, todas en verde**.
- `npm run build`: **sin errores** (`vue-tsc --noEmit` + `vite build`); la PWA
  generó el service worker y precacheó 16 entradas.
- `npm run lint`: **sin hallazgos**.
- `npm run preview`: respondió **HTTP 200** en `http://localhost:4173/`.
- Repositorio Git inicializado, rama `main`, árbol de trabajo limpio.
- Historial: `e5f8b2c` (*Initial commit*) y `159ad2e` (*Hito 2: selección de
  cliente y checklist manual*).

### Verificación del Hito 3

- `npm run test:run`: **6 archivos de prueba, 65 pruebas, todas en verde**.
- `npm run build`: **sin errores** (`vue-tsc --noEmit` + `vite build`); la PWA
  generó el service worker y precacheó 16 entradas.
- `npm run lint`: **sin hallazgos**.
- `npm run preview`: respondió **HTTP 200** en `http://localhost:4174/` (el
  puerto 4173 estaba ocupado por una instancia de preview anterior).
- Revisión visual a 360 px y prueba en un Galaxy A33 real: **No verificada**
  desde el repositorio (no hay captura ni registro).

### Aclaración sobre el historial Git

El resumen del Hito 1 indicaba que en ese momento **no existía repositorio
Git**. Eso ya no describe el estado actual: el repositorio está inicializado y
el commit inicial `e5f8b2c` contiene el Hito 1 (además de `AGENTS.md`, README,
configuración y assets iniciales). El commit `159ad2e` contiene únicamente los
cambios del Hito 2 (15 archivos, +1223/−70); `d7beb8c` agrega este documento,
`90cfaa5` contiene el Hito 3 (20 archivos, +1903/−88), `a055337` actualiza este
documento para el Hito 3, `0244693` limpia los avisos locales al cambiar de
cliente, `86378d8` contiene el Hito 4 (13 archivos, +1085/−11), `3d7ad55`
actualiza `PROGRESS.md` y `README.md` para el Hito 4, `26d328c` contiene el
Hito 5 (20 archivos, +1880/−6), `70dae70` contiene el Hito 6 (15 archivos,
+1569/−5), `5db2a2b` contiene el Hito 7 (9 archivos, +1339/−117) y `4cb3ceb`
contiene el Hito 8 (24 archivos, +2362/−49) y agrega `fflate` como dependencia
de ejecución; `da2d4b0` contiene el Hito 8.1 (6 archivos, +73/−340), que retira
Compartir; `793a03e` contiene el Hito 9 (21 archivos, +2484/−32), que agrega el
emparejamiento de documentos; `b950eff` contiene el Hito 10 (6 archivos,
+528/−1), que agrega la ayuda del SAT.

No es posible verificar desde el historial si el Hito 1 se desarrolló antes de
inicializar Git; lo que sí queda confirmado es **qué archivos quedaron incluidos
en cada commit**. Para efectos de este documento, el Hito 1 se considera
incluido en `e5f8b2c` y el Hito 2 en `159ad2e`.

## 2. Hito 1 — Scaffolding

### Alcance y resultado

Proyecto Vue 3 + TypeScript + Pinia + PWA creado en la raíz del repositorio, con
la estructura de carpetas propuesta, `src/data/clients.json` con los cuatro
clientes, tipos TypeScript equivalentes y validación con mensajes en pantalla.
Sin backend, base de datos ni persistencia.

### Stack verificado

Versiones instaladas comprobadas con `npm ls` y `package.json`:

| Componente | Versión |
| --- | --- |
| Node.js (entorno de revisión) | 24.18.0 |
| npm (entorno de revisión) | 11.16.0 |
| Vue | 3.5.45 |
| Pinia | 4.1.0 |
| Vite | 8.3.6 |
| `@vitejs/plugin-vue` | 6.0.10 |
| TypeScript | 5.9.3 |
| `vue-tsc` | 3.3.14 |
| `vite-plugin-pwa` | 2.0.0 |
| Vitest | 5.1.0 |
| ESLint | 10.14.0 |
| `@eslint/js` | 10.0.1 |
| `eslint-plugin-vue` | 10.12.0 |
| `typescript-eslint` | 8.72.1 |
| `vue-eslint-parser` | 10.4.1 |
| `@vue/tsconfig` | 0.9.1 |

Notas:

- TypeScript se mantiene en 5.9.3 porque `typescript-eslint` aún no soporta
  TypeScript 7 (decisión reportada por el Hito 1; no se reverificó el estado
  actual de compatibilidad de esas herramientas).
- CSS propio con variables (modo claro/oscuro), sin framework de UI.
- Sin backend, base de datos, servicios de terceros ni persistencia.

### Archivos clave

Verificados en el repositorio:

- `vite.config.ts`: alias `@` → `src`, configuración de PWA y de Vitest.
- `tsconfig.json`: archivo único, extiende `@vue/tsconfig/tsconfig.dom.json`.
- `env.d.ts`.
- `eslint.config.js`: flat config con JS recomendado, TypeScript, Vue y reglas
  propias.
- `index.html`: `lang="es-MX"`, viewport con `viewport-fit=cover`.
- `src/main.ts`, `src/App.vue`, `src/assets/styles/main.css`.
- `src/data/clients.json`.
- `src/types/client.ts` (`ClientsConfig`, `ClientConfig`, `ResolvedClient`,
  `ClientDefaults`, `DocumentDefinition`, variables de plantilla).
- `src/services/validation.ts`, `src/services/clients.ts`.
- `src/stores/clients.ts`.
- `src/services/validation.test.ts` (**17 pruebas**).
- `public/`: `favicon.svg`, `icon-192.png`, `icon-512.png`,
  `maskable-512.png`, `apple-touch-icon.png`.
- `scripts/generate-icons.mjs` (solo `node:zlib`).
- `README.md`.

### `clients.json`

Estructura verificada:

- `version: 1`.
- `defaults`: `cc: ["yopongotambien@gmail.com"]`,
  `subjectTemplate: "BARLET - {uuidSuffix}"`, `body: ""`,
  `zipNameTemplate: "{uuidSuffix}"`.
- `renameSuggestions`: `FIRMA REM`, `FIRMA FAC`, `FIRMA OC`, `REMISION`.
- `satVerifyUrl`: portal de verificación del SAT.
- Clientes:
  - `pipas-ledesma`: 4 documentos, todos `multiple: false`; incluye `to` y CC.
  - `ossa`: OC y remisiones `multiple: true`; la remisión define
    `pairsWith: "oc"` y `autoRenameTemplate: "Remision {pairedBaseName}"`.
  - `dicom`: 4 documentos.
  - `jrc`: 7 documentos, remisiones múltiples, documento de verificación SAT y
    `showSatHelper: true`.
- Los arreglos `to` de OSSA, Dicom y JRC están vacíos a propósito para que el
  usuario los llene editando el JSON.

### Validación

`parseClientsConfig` devuelve una unión discriminada:

```ts
{ ok: true, config, warnings } | { ok: false, errors, warnings }
```

Nunca lanza excepciones y produce mensajes en español con la ruta del problema.
Reglas verificadas en `src/services/validation.ts`:

- `version` debe ser exactamente `1`.
- `defaults.cc` no puede quedar vacío.
- Variables permitidas en plantillas: `{uuidSuffix}`, `{uuid}`, `{rfcEmisor}`,
  `{rfcReceptor}` y `{clientName}`; `{pairedBaseName}` solo se admite en
  `autoRenameTemplate`.
- Ids de cliente únicos con patrón kebab-case (minúsculas, números y guiones).
- `to` ausente o vacío solo genera advertencia.
- Correos repetidos se deduplican.
- Documentos con `key` única, `label` obligatorio y `kind` entre `pdf`, `xml`,
  `image` u `other`.
- Normalización: `kind` por defecto es `other` (o `xml` si `isCfdiSource`);
  `required` por defecto `true`; `multiple` por defecto `false`;
  `isCfdiSource` por defecto `false`.
- `pairsWith` debe apuntar a otro documento existente del mismo cliente y
  requiere `autoRenameTemplate`.
- Las claves desconocidas se ignoran.
- Si `defaults` es inválido se detiene la validación (*fail-fast*); el resto de
  errores se acumulan.

### API y store

Verificado:

- `resolveClient(client, defaults)` aplica la herencia de `cc`,
  `subjectTemplate`, `body` y `zipNameTemplate`; `showSatHelper` toma `false`
  por defecto.
- `loadClientsConfig(raw = rawConfig)` carga el JSON y devuelve los perfiles
  resueltos, sin lanzar excepciones.
- `useClientsStore()` expone `loadResult`, `isValid`, `errors`, `warnings`,
  `clients` y `config`.
- La lista de clientes y la configuración son de solo lectura en la interfaz;
  los cambios se hacen en el JSON y requieren recargar.

### PWA

Verificado en `vite.config.ts`:

- Manifest: nombre «Empaquetador de entregas», `short_name` «Empaquetador»,
  `lang: "es-MX"`, `display: "standalone"`, orientación vertical, tema y fondo
  `#0f172a`, `start_url` y `scope` en `"./"`.
- `registerType: "autoUpdate"`.
- Workbox precachea JS, CSS, HTML, SVG, PNG, ICO y webmanifest.
- Para GitHub Pages bajo subruta:
  `VITE_BASE_PATH=/packerium/ npm run build`. En Netlify o dominio propio se
  usa la base por defecto `/`.

### Verificación del Hito 1

- `npm run build`: sin errores.
- `npm run lint`: limpio.
- `src/services/validation.test.ts`: 17 pruebas.
- `npm run preview`: HTTP 200.
- El total actual del proyecto es 36 pruebas porque incluye las del Hito 2.

## 3. Hito 2 — Selección de cliente y checklist

### Resultado funcional

Verificado en `src/App.vue`, `src/components/` y `src/stores/session.ts`:

- Desplegable de cliente con opción inicial «Selecciona un cliente».
- Checklist manual por documento, con badge **Requerido/Opcional** y estado
  **Falta/Listo/Sin marcar**.
- El renglón completo del checkbox es el área táctil (mínimo 56 px de alto);
  el checkbox visual mide 28 × 28 px.
- Slots `multiple`: contador «N marcado(s)» y botones − / + de 48 × 48 px. No
  hay máximo; el botón − se deshabilita en cero.
- Barra de progreso «X de Y documentos listos» y línea
  «Requeridos: X de Y».
- Pendientes resaltados con el resumen «Falta marcar: …»; los opcionales sin
  marcar se muestran aparte. La lista no se reordena.
- Confirmación nativa (`window.confirm`) al cambiar de cliente con marcas:
  cancelar conserva todo; aceptar reinicia el checklist.
- Correo en solo lectura: Para, CC y Asunto. Si `to` está vacío se muestra
  «Sin correos configurados (edita clients.json)».
- El asunto se muestra como plantilla literal hasta el Hito 5.
- Cero persistencia: no se usa `localStorage`, `sessionStorage` ni `indexedDB`.
- El checklist solo advierte; nunca bloquea.

### Archivos

Nuevos en el commit `159ad2e`:

- `src/types/checklist.ts`: `SlotEntry`, `ChecklistState`, `SlotProgress`,
  `ChecklistProgress`.
- `src/services/checklist.ts`: funciones puras `emptyChecklist`, `entriesFor`,
  `toggleSingle`, `addEntry`, `removeLastEntry`, `countEntries`,
  `calculateProgress`.
- `src/services/checklist.test.ts` (9 pruebas).
- `src/services/clients.test.ts` (3 pruebas).
- `src/stores/session.ts` y `src/stores/session.test.ts` (7 pruebas).
- `src/components/ClientSelect.vue`, `SlotChecklist.vue`, `SlotItem.vue`,
  `EmailPreview.vue`.

Modificados:

- `src/App.vue`, `src/assets/styles/main.css`, `eslint.config.js`
  (`no-undef` desactivado en TypeScript/Vue), `README.md` y
  `src/stores/clients.ts` (comentario).

### Modelo y estado

Verificado:

- `SlotEntry { id: string; fileId: string | null }`. En el Hito 2 todos los
  `fileId` son `null`; el campo queda preparado para archivos reales.
- `ChecklistState = Record<string, SlotEntry[]>`.
- Store `session` (Pinia, setup store):
  - Estado: `currentClientId`, `checklist`.
  - Derivados: `clients`, `currentClient`, `hasMarks`, `progress`.
  - Acciones: `selectClient`, `toggleDocument`, `incrementDocument`,
    `decrementDocument`.
- `selectClient` reinicia siempre el checklist; un id desconocido deja la
  sesión vacía.
- Los ids de marcas son secuenciales (`entry-1`, `entry-2`, …).
- Las funciones del servicio devuelven estado nuevo sin mutar el original.

### Progreso

Verificado en `calculateProgress`:

- `total` cuenta todos los documentos del perfil, incluidos los opcionales.
- `ready` cuenta documentos con al menos un elemento.
- Un slot múltiple está listo desde su primer elemento.
- `pending` ordena primero los requeridos y conserva el orden del perfil dentro
  de cada grupo.
- `complete` solo es verdadero si todos los documentos tienen marca.
- El avance es informativo; no bloquea ninguna acción.

### Verificación del Hito 2

- `npm run build`: sin errores.
- `npm run lint`: limpio.
- `npm run test:run`: 36 pruebas en 4 archivos, todas en verde.
- Revisión visual reportada a 360 × 800 sin scroll horizontal: **No
  verificado** en esta revisión (no hay captura ni registro en el repositorio).

### Decisiones del Hito 2

- Estado del checklist en memoria con Pinia, sin persistencia.
- `SlotEntry` preparado para archivos reales mediante `fileId`.
- El avance cuenta documentos, no archivos.
- No se agregaron dependencias.

## 4. Hito 3 — Carga de archivos y asignación a slots

**Fecha:** 5 de noviembre de 2026. **Commit del código:** `90cfaa5`.

### Resultado funcional

Verificado en `src/App.vue`, `src/components/` y `src/stores/workspace.ts`:

- **Agregar archivos** abre el selector del sistema (`<input type="file">`
  múltiple, `accept` amplio para PDF, XML e imágenes). **Tomar foto** usa
  `accept="image/*"` con `capture="environment"`. Se puede agregar en varias
  tandas y los archivos se acumulan.
- Cada archivo aparece en una **tarjeta** con el nombre original intacto, el
  tipo (MIME o extensión) y el tamaño legible (`512 B`, `1.5 MB`…).
- **Imágenes:** miniatura con object URL. Al tocarla se abre una vista ampliada
  en un modal que se cierra con el botón **Cerrar**, tocando el fondo o con
  `Escape`. Las fotos **HEIC/HEIF** no se intentan renderizar: muestran un
  ícono genérico y un aviso claro.
- **PDF, XML y otros:** botón **Abrir** que usa el object URL en una pestaña
  nueva (`noopener,noreferrer`).
- **Asignación manual** con el desplegable «¿Qué documento es?». Los archivos
  pendientes quedan en la sección **Sin asignar**; los clasificados, en
  **Asignados**. La asignación se puede quitar desde el mismo desplegable.
- **Checklist integrado:** un documento está listo si tiene archivos asignados
  **o** una marca manual. Cada slot muestra los nombres de sus archivos. Un
  slot simple con más de un archivo solo muestra un aviso.
- **Cambio de cliente:** si hay archivos o marcas, se pide confirmación; al
  aceptar se reinician el checklist y el área de trabajo (liberando los object
  URLs).
- **Duplicados:** mismo nombre + tamaño + fecha de modificación se omite y se
  avisa con la lista de nombres. No se duplica en silencio.
- **Tamaño total:** si supera 25 MB se muestra un aviso suave, sin bloquear.
- **Quitar archivo:** pide confirmación y libera el object URL.
- Cero persistencia: no se usa `localStorage`, `sessionStorage` ni `indexedDB`.

### Archivos

Nuevos en el commit `90cfaa5`:

- `src/types/workspace.ts` (`WorkFile`, `WorkFileKind`, `FileIdentity`,
  `AddFilesResult`).
- `src/services/workspace.ts` y `src/services/workspace.test.ts`.
- `src/stores/workspace.ts` y `src/stores/workspace.test.ts`.
- `src/components/FilePicker.vue`, `FileCard.vue`, `ImagePreview.vue` y
  `WorkspacePanel.vue`.

Modificados:

- `src/App.vue` (integra el panel de archivos y actualiza el subtítulo).
- `src/components/ClientSelect.vue` (confirmación también por archivos).
- `src/components/SlotChecklist.vue` y `SlotItem.vue` (archivos, marcas y
  avisos por slot).
- `src/stores/session.ts` y `src/stores/session.test.ts`.
- `src/services/checklist.ts` y `src/services/checklist.test.ts`.
- `src/types/checklist.ts`.
- `src/assets/styles/main.css` (botones, tarjetas, modal, grupos y avisos).
- `README.md`.

### Modelo y decisiones

- `WorkFile` guarda `id`, `File` original, `originalName`, `mimeType`, `size`,
  `extension`, `kind`, `objectUrl`, `slotKey`, `lastModified`, `isHeic` y
  `addedAt`. Todo en memoria.
- **La asignación vive en `WorkFile.slotKey`**, no en `SlotEntry.fileId`. Hay
  una sola fuente de verdad; `SlotEntry.fileId` queda reservado y en `null`.
  Esto reemplaza la idea provisional anotada al cerrar el Hito 2.
- `calculateProgress(documents, state, assignedCounts)` suma archivos y marcas:
  `count = assignedCount + manualCount`; `ready = count > 0`. Un slot múltiple
  sigue listo desde su primer elemento (archivo o marca).
- **Slots múltiples:** el contador muestra primero los archivos asignados y
  además las marcas manuales. Los botones **− / +** solo ajustan marcas
  manuales; nunca borran archivos. Se conserva el control porque no rompe la
  coherencia y sigue siendo útil para documentos sin archivo.
- **Slots simples:** el checkbox ahora significa «marcar como listo sin
  archivo». Marcar o desmarcar no asigna ni elimina archivos.
- **Duplicados:** `findDuplicateFile` compara nombre, tamaño y `lastModified`.
  Los duplicados del mismo lote y de lotes anteriores se omiten.
- **Object URLs:** uno por archivo, con `loading="lazy"` y `decoding="async"`.
  Se revocan al quitar el archivo, al reiniciar el área de trabajo y al cambiar
  de cliente. No se usa base64.
- **HEIC/HEIF:** se detectan por extensión o MIME; no se fuerza la vista
  previa. El archivo se conserva para los hitos de conversión/ZIP.
- El aviso de **25 MB** (`ATTACHMENT_WARNING_BYTES`) es informativo; el ZIP
  todavía no existe (Hito 8).
- `originalName` no se modifica: es la base para el renombrado del Hito 4.

### Pruebas y verificación

- Se agregaron **29 pruebas** (de 36 a 65 en total):
  - `src/services/workspace.test.ts` (16): extensión, detección de tipo,
    HEIC, formato de tamaño, construcción de `WorkFile`, duplicados,
    asignaciones/totales y «listo».
  - `src/stores/workspace.test.ts` (7): alta, duplicados en lote y contra
    existentes, quitar + `revokeObjectURL`, asignar/desasignar y reinicio.
  - `src/services/checklist.test.ts` (+3): listo solo por archivo, combinación
    archivo + marca y conteos inválidos.
  - `src/stores/session.test.ts` (+3): avance con archivos, combinación con
    marcas y reinicio del área de trabajo al cambiar de cliente.
- `npm run test:run`: **6 archivos, 65 pruebas en verde**.
- `npm run build`: **sin errores**; PWA con 16 entradas precacheadas.
- `npm run lint`: **sin hallazgos**.
- `npm run preview`: **HTTP 200**.
- Revisión visual a 360 px y prueba en Galaxy A33 real: **No verificada**.

## 5. Hito 4 — Renombrado mixto

**Fecha:** 6 de noviembre de 2026. **Commit del código:** `86378d8`.

### Resultado funcional

Verificado en `src/components/`, `src/stores/workspace.ts` y
`src/services/naming.ts`:

- Cada tarjeta de archivo tiene un botón **Renombrar** que despliega un campo
  de texto con la **base editable** y la **extensión fija** al lado. La
  extensión no se puede escribir por accidente.
- Las **sugerencias** vienen de `renameSuggestions` en `clients.json`
  (`FIRMA REM`, `FIRMA FAC`, `FIRMA OC`, `REMISION` y las que se agreguen al
  JSON). Se muestran como chips que hacen wrap y rellenan el campo, que sigue
  siendo editable.
- **Aceptar** valida y guarda; **Cancelar** descarta el borrador; **Restaurar
  nombre original** devuelve la base original. La extensión actual se conserva
  al restaurar, para no romper una futura conversión a PDF.
- Al abrir el renombrado se enfoca el campo y se desplaza al centro de la
  pantalla, para que el teclado del teléfono no tape las sugerencias ni el
  botón Aceptar.
- Cuando el nombre final difiere del original, la tarjeta muestra
  `Original: x.jpg → Final: FIRMA REM.jpg`. El nombre final es el que aparece
  como título de la tarjeta, en la vista ampliada y en los archivos listados
  dentro de cada slot del checklist.
- Se muestra un **aviso global** en el panel y un aviso en **cada tarjeta
  implicada** cuando dos o más nombres finales coinciden sin distinguir
  mayúsculas. La tarjeta ofrece **Agregar sufijo (2)**, que aplica el siguiente
  sufijo libre (`(2)`, `(3)`…) sin renombrar en silencio.
- Las colisiones son solo advertencias: no bloquean asignar, quitar ni seguir
  trabajando. El bloqueo o resumen definitivo llegará con el ZIP (Hito 8).
- Cambiar de cliente reinicia el área de trabajo completa, incluidos los
  nombres editados. No se usa persistencia.

### Modelo de nombres

- `WorkFile.originalName` nunca se modifica.
- Se agregaron `baseName`, `nameExtension` y `nameOrigin`:
  - `baseName`: parte editable.
  - `nameExtension`: extensión fija **con punto** y con las mayúsculas
    originales (`".JPG"`). En el Hito 6 podrá cambiarse a `".pdf"`.
  - `nameOrigin`: `original` | `manual` | `auto`. Hoy solo se usan los dos
    primeros; `auto` queda reservado para el emparejamiento del Hito 9.
- `WorkFile.extension` (minúsculas, sin punto) se conserva para la detección de
  tipo y los íconos; no es la fuente del nombre final.
- `finalNameOf(file)` en `src/services/naming.ts` es la única forma de derivar
  el nombre final: `baseName + nameExtension`.

### Validación y colisiones

Funciones puras verificadas en `src/services/naming.ts`:

- `splitFileName`: separa base y extensión; maneja varios puntos
  (`remision.final.JPG`), nombres sin extensión y nombres que empiezan con
  punto (`.gitignore`). Un punto final no se considera extensión.
- `sanitizeBaseName`: quita espacios de los extremos y colapsa los repetidos.
- `validateBaseName`: rechaza nombres vacíos, caracteres inválidos
  (`/ \ : * ? " < > |`), caracteres de control, nombres terminados en punto y
  bases de más de **120 caracteres**. Los mensajes están en español e indican
  los caracteres encontrados.
- `findNameCollisions`: compara nombres finales en minúsculas y devuelve solo
  los grupos con dos o más archivos. Participan todos los archivos del área de
  trabajo (hoy todos irían al ZIP).
- `nextAvailableBaseName`: calcula el siguiente sufijo libre y respeta el
  límite de longitud; si la base ya tenía `(n)`, continúa la numeración.

### Archivos

Nuevos en `86378d8`:

- `src/services/naming.ts` y `src/services/naming.test.ts`.
- `src/components/RenameField.vue`.

Modificados:

- `src/types/workspace.ts` (`WorkFileNameOrigin` y los campos nuevos).
- `src/services/workspace.ts` (`createWorkFile` inicializa base, extensión y
  origen).
- `src/stores/workspace.ts` (`renameFile`, `restoreOriginalName`,
  `addSuffixToName`, `nameCollisions`, `collidingFileIds`).
- `src/stores/workspace.test.ts`.
- `src/components/FileCard.vue`, `WorkspacePanel.vue`, `SlotItem.vue` e
  `ImagePreview.vue`.
- `src/App.vue` (subtítulo del hito).
- `src/assets/styles/main.css` (campo de texto, chips, avisos y acciones de
  renombrado).

### Verificación del Hito 4

- `npm run test:run`: **7 archivos de prueba, 87 pruebas, todas en verde**
  (se agregaron 22: 17 de `naming.test.ts` y 5 del store de renombrado).
- `npm run build`: **sin errores** (`vue-tsc --noEmit` + `vite build`); la PWA
  generó el service worker y precacheó 16 entradas.
- `npm run lint`: **sin hallazgos**.
- `npm run preview -- --port 4175`: respondió **HTTP 200**.
- Revisión visual a 360 px y prueba en un Galaxy A33 real: **No verificada**
  desde el repositorio (no hay captura ni registro).

### Decisiones del Hito 4

- El nombre final **no se guarda**: se deriva con `finalNameOf` para que el
  Hito 6 (extensión `.pdf`) y el Hito 9 (nombres automáticos) solo actualicen
  los campos de entrada.
- La extensión conserva su texto original (incluidas mayúsculas) porque la
  app no debe cambiar el nombre del archivo más de lo que el usuario pide.
- El sufijo se aplica **solo cuando el usuario toca el botón**; la app nunca
  renombra ni resuelve colisiones por su cuenta.
- Restaurar el nombre original cambia solo la base y deja la extensión actual;
  así una imagen convertida a PDF no vuelve a `.jpg` por accidente.
- Las colisiones se calculan sobre **todos** los archivos del área de trabajo,
  no solo los asignados, porque hoy no hay una decisión de exclusión para el
  ZIP.
- Los chips de sugerencias son botones de al menos 44 px y hacen wrap; el
  formulario usa una fila flexible con `min-width: 0` para no provocar scroll
  horizontal a 360 px.
- No se agregaron dependencias.

## 6. Hito 5 — Lectura de XML (CFDI)

**Fecha:** 6 de noviembre de 2026. **Commit del código:** `26d328c`.

### Resultado funcional

Verificado en `src/services/cfdi.ts`, `src/stores/cfdi.ts`,
`src/components/CfdiInfoPanel.vue`, `src/components/EmailPreview.vue` y
`src/composables/useClipboard.ts`:

- Al asignar un archivo al documento con `isCfdiSource: true` se lee con
  `file.text()` (UTF-8). Los archivos sin asignar o asignados a otros
  documentos **no se leen**.
- El panel **Datos del XML** aparece solo cuando hay un archivo asignado a ese
  documento. Mientras lee muestra «Leyendo el XML…»; si algo falla muestra el
  error en español.
- Con XML válido se muestra:
  - **Sufijo del UUID** en grande y destacado, con botón **Copiar sufijo**.
  - **UUID completo**, **RFC Emisor** y **RFC Receptor**, cada uno con su botón
    de copiar (si falta un RFC se muestra «No disponible» sin botón).
- Si el XML no tiene guiones en el UUID, se usa el UUID completo como sufijo y
  se advierte. Si faltan Emisor/Receptor o su atributo `Rfc`, se devuelve
  `ok: true` con el campo en `null` y una advertencia.
- Si hay varios timbres fiscales se usa el primero y se advierte.
- Si hay más de un XML asignado al documento CFDI se usa **el primero
  asignado** (`WorkFile.assignmentOrder`) y se muestra un aviso con el nombre.
- Al desasignar, quitar o reemplazar el XML se limpia el estado. Al renombrar
  el archivo **no se vuelve a leer**: los datos dependen del contenido.
- Cambiar de cliente reinicia el área de trabajo y los datos del CFDI.
- `EmailPreview.vue` muestra el asunto renderizado cuando hay XML válido
  (por ejemplo `BARLET - EEEEEEEEEEEE`) y la plantilla literal cuando no lo hay.
  También muestra una vista previa de `zipNameTemplate` + `.zip`; sin XML
  indica «Se calculará al cargar el XML».
- El nombre del ZIP se sanea con las reglas de `naming.ts`; si queda vacío se
  usa `paquete.zip`.
- Las variables sin valor se dejan literales (`{rfcEmisor}`), nunca
  `undefined`; la interfaz avisa qué variables quedaron sin sustituir.
- Copiar usa `navigator.clipboard.writeText` y, si no existe o falla, un
  `textarea` temporal con `document.execCommand('copy')`. La confirmación
  «Copiado» se limpia sola y hay un mensaje claro si ambos métodos fallan.
- Cero persistencia: no se usa `localStorage`, `sessionStorage` ni `indexedDB`.

### Archivos

Nuevos en `26d328c`:

- `src/types/cfdi.ts` (`CfdiData`, `CfdiParseResult`).
- `src/services/cfdi.ts` y `src/services/cfdi.test.ts` (14 pruebas).
- `src/services/templates.ts` y `src/services/templates.test.ts` (13 pruebas).
- `src/stores/cfdi.ts` y `src/stores/cfdi.test.ts` (11 pruebas).
- `src/composables/useClipboard.ts` y `src/composables/useClipboard.test.ts`
  (5 pruebas).
- `src/components/CfdiInfoPanel.vue` y `src/components/CopyButton.vue`.
- `src/test/fixtures/cfdi.ts` (fixtures ficticios compartidos).

Modificados:

- `src/App.vue` (integra el panel y actualiza el subtítulo).
- `src/components/EmailPreview.vue` (asunto renderizado y vista previa del ZIP).
- `src/types/workspace.ts` y `src/services/workspace.ts` (`assignmentOrder`).
- `src/stores/workspace.ts` (`assignFile` registra el orden de asignación).
- `src/assets/styles/main.css` (panel CFDI, sufijo destacado, campos, avisos y
  botones de copiar).
- `package.json` y `package-lock.json` (`happy-dom` como **devDependency**).

### Modelo y decisiones

- **`parseCfdi` es un servicio puro**: no depende de Vue/Pinia, nunca lanza
  excepciones y devuelve una unión discriminada. Usa `DOMParser` y resuelve los
  nodos por namespace/`localName` (`getElementsByTagNameNS('*', …)`), no por el
  prefijo textual. Se probó con CFDI 4.0, 3.3 y prefijos distintos.
- **Orden de validación:** XML vacío → error de parseo/`parsererror` → sin
  Comprobante → sin Timbre Fiscal Digital dentro de Complemento → UUID vacío.
  Después se calculan sufijo y RFC.
- **El UUID es imprescindible; los RFC no.** La indicación de «Emisor o
  Receptor ausente» se resolvió como **advertencia** (no error) porque el UUID
  ya permite calcular el asunto y el nombre del ZIP. Se documenta aquí para que
  no se interprete como omisión.
- **`uuidSuffix`:** parte posterior al último guion. Si no hay guion o el último
  segmento queda vacío, se usa el UUID completo y se advierte.
- **Estado en memoria ligado al `WorkFile`:** `stores/cfdi.ts` guarda
  `entries: Record<fileId, CfdiEntry>` y un `watch` sobre el id del archivo
  fuente. Al cambiar el id se descarta la entrada anterior; al quedar sin fuente
  se vacía el mapa.
- **Primer XML asignado:** se añadió `assignmentOrder` a `WorkFile` (secuencia
  de sesión). Se elige el menor valor, no el primero en el orden de alta. Al
  desasignar vuelve a `null`.
- **Plantillas:** `renderTemplate` solo sustituye las cinco variables
  admitidas y deja el texto literal si falta el valor. `renderZipFileName`
  aplica `sanitizeZipBaseName` (caracteres inválidos de `naming.ts`, controles,
  punto final, máximo 120 caracteres) y agrega `.zip`.
- **Copiado reutilizable:** `useClipboard` centraliza la API moderna, el
  respaldo con `textarea` y la limpieza de la confirmación. `CopyButton.vue` lo
  usa para no repetir lógica; se reutilizará en los hitos 7 y 10.
- **`happy-dom` justificado:** Vitest corre con `environment: 'node'` y Node no
  incluye `DOMParser`. Se agregó `happy-dom` **solo como devDependency** y solo
  se aplica con `// @vitest-environment happy-dom` en las pruebas de CFDI, del
  store y del portapapeles. La app no la importa y no entra en el bundle.
- **Sin dependencias de ejecución nuevas.**

### Pruebas y verificación

- `npm run test:run`: **11 archivos de prueba, 130 pruebas, todas en verde**
  (se agregaron 43: 14 de CFDI, 13 de plantillas, 11 del store CFDI y 5 del
  portapapeles).
- `npm run build`: **sin errores** (`vue-tsc --noEmit` + `vite build`); la PWA
  generó el service worker y precacheó 16 entradas.
- `npm run lint`: **sin hallazgos**.
- `npm run preview -- --port 4176`: respondió **HTTP 200** en
  `http://localhost:4176/`.
- Revisión visual a 360 px y prueba en un Galaxy A33 real: **No verificada**
  desde el repositorio (no hay captura ni registro).
- Todos los XML, UUID y RFC de las pruebas son **ficticios**; no hay documentos
  fiscales reales en el repositorio.

## 7. Hito 6 — Conversión imagen → PDF

**Fecha:** 6 de noviembre de 2026. **Commit del código:** `70dae70`.

### Resultado funcional

- Cada tarjeta JPEG/PNG muestra **Convertir a PDF** (48 px). HEIC/HEIF y otros
  formatos no se convierten y muestran un aviso; nunca es automático.
- La conversión es de una en una: la tarjeta muestra «Convirtiendo a PDF…»,
  deshabilita sus controles y el resto no puede iniciar otra conversión.
- Al terminar, el `WorkFile` se reemplaza por el PDF: cambian `file`, `mimeType`,
  `size`, `extension`, `kind` y `nameExtension`; se conservan `slotKey`,
  `baseName`, `nameOrigin` y `originalName`; se revoca el URL anterior y se crea
  uno nuevo.
- La tarjeta muestra «Convertido a PDF», tamaño antes → después, **Abrir**,
  **Deshacer conversión** y aviso suave si el PDF pesa más.
- Deshacer restaura archivo, MIME, tamaño, extensión, tipo, `nameExtension` e
  `isHeic`, y revoca el URL del PDF. `markZipGenerated()` prepara el bloqueo del
  Hito 8.
- El total, el aviso de 25 MB, las colisiones y el nombre final se recalculan
  con el PDF; el original de `convertedFrom` no suma ni irá al ZIP.
- Quitar el archivo, reiniciar el área o cambiar de cliente liberan el URL
  vigente y descartan el original guardado.

### Archivos

Nuevos: `src/config/imageToPdf.ts`, `src/services/imageToPdf.ts` y su prueba,
`src/services/imageToPdfBrowser.ts`.

Modificados: `src/types/workspace.ts`, `src/services/workspace.ts`,
`src/stores/workspace.ts` y su prueba, `src/stores/session.test.ts`,
`src/components/FileCard.vue`, `src/components/WorkspacePanel.vue`,
`src/App.vue`, `src/assets/styles/main.css` y `package.json`/`package-lock.json`.

### Decisiones

- **pdf-lib 1.17.1** es la única dependencia de ejecución nueva: genera el PDF
  en el dispositivo y se carga con `import()` dinámico, separada del bundle.
- La lógica pura está en `services/imageToPdf.ts`: `computeTargetSize` reduce
  proporcionalmente sin ampliar; `computePagePlacement` usa A4 vertical u
  horizontal, margen de 24 pt y centrado sin deformar.
- Constantes en `config/imageToPdf.ts`: `MAX_LONG_EDGE = 2000`,
  `JPEG_QUALITY = 0.8`, medidas A4, margen y formatos admitidos.
- El adaptador decodifica con `createImageBitmap(..., { imageOrientation:
  'from-image' })`, pinta fondo blanco (PNG transparente), exporta JPEG y
  libera `bitmap.close()` y el canvas. Se recomprime siempre para fijar la
  orientación EXIF; incrustar el JPEG original podría mostrarlo girado.
- `convertImagesToPdf` acepta un **arreglo** y recibe `prepareImage` y
  `createPdfWriter` inyectables; la UI convierte una a la vez y las pruebas
  inyectan un convertidor falso.
- Los errores (HEIC/HEIF, decodificación, memoria, pdf-lib) se devuelven en
  español como `ok: false` y dejan intacto el archivo. No hay decodificador
  HEIC.

### Verificación

- `npm run test:run`: **12 archivos, 156 pruebas en verde** (26 nuevas: 13 del
  servicio, 12 del store de archivos y 1 de sesión).
- `npm run build`: **sin errores**; bundle inicial `index-*.js` de 134.27 kB
  (gzip 48.53 kB) y chunk dinámico de pdf-lib `es-*.js` de **428.46 kB**
  (gzip 178.44 kB). La PWA precacheó 17 entradas.
- `npm run lint`: **sin hallazgos**.
- `npm run preview -- --port 4177`: respondió **HTTP 200**.
- Revisión visual a 360 px y prueba en un Galaxy A33 real: **No verificada**
  desde el repositorio (no hay captura ni registro).

## 8. Hito 7 — Correo editable

**Fecha:** 7 de noviembre de 2026. **Commit del código:** `5db2a2b`.

### Resultado funcional

- **Para** y **CC** se precargan del perfil y se muestran como chips con botón
  de quitar de 44 × 44 px. Se agregan con Enter, coma, espacio, punto y coma, al
  salir del campo o al pegar varios correos. Los inválidos se quedan en el campo
  con un mensaje en español; los duplicados se omiten con aviso.
- El **Asunto** es editable. Mientras no se edite a mano se deriva de la
  plantilla del perfil y de los datos del XML (`BARLET - ZZZZZZ`); sin XML se
  muestra la plantilla literal. Al editarlo, `subjectEdited` queda en `true` y
  los cambios posteriores del XML, renombrados, conversiones o asignaciones
  **no lo sobrescriben**.
- Botones **Restaurar asunto automático** y **Restaurar destinatarios del
  perfil**; este último devuelve Para y CC tal como están en `clients.json`.
- Botones de **Copiar** para Para, CC y Asunto con `CopyButton.vue` y
  `useClipboard`; el texto de los destinatarios se une con `", "`.
- Avisos suaves si Para está vacío, si CC está vacío o si el asunto conserva
  variables sin sustituir. Ninguno bloquea.
- Texto fijo **«Cuerpo: solo el ZIP adjunto»** y botón
  **«Abrir correo (sin adjunto)»** con el `mailto:` generado y la nota «El ZIP
  se adjunta manualmente». Si la URL supera ~2000 caracteres se advierte.
- Al enfocar un campo se desplaza al centro para que el teclado no lo tape. Se
  conserva la vista previa del nombre del ZIP del Hito 5, sin generar el archivo.

### Archivos

Nuevos: `src/services/emails.ts` y su prueba, `src/stores/email.ts` y su prueba,
`src/components/EmailForm.vue`.

Modificados: `src/App.vue`, `src/components/CopyButton.vue` (prop `disabled`) y
`src/assets/styles/main.css`. Eliminado: `src/components/EmailPreview.vue`
(reemplazado por `EmailForm.vue`).

### Decisiones

- `services/emails.ts` es puro: valida, parsea separadores y el formato
  `Nombre <persona@ejemplo.com>`, deduplica y construye el `mailto:` sin cuerpo.
- `stores/email.ts` reinicia el correo con un `watch` **síncrono** sobre
  `session.currentClientId`, junto con el checklist y el área de trabajo. El
  asunto manual vive en `manualSubject` y solo se usa si `subjectEdited` es
  verdadero; el automático siempre se deriva.
- El `mailto:` deja los destinatarios separados por coma sin codificar y aplica
  `encodeURIComponent` a CC y asunto (espacios como `%20`). No incluye cuerpo.
- Las operaciones de archivos no escriben en este store: por diseño, asignar,
  renombrar o convertir no puede perder las ediciones.

### Verificación

- `npm run test:run`: **14 archivos, 178 pruebas en verde** (22 nuevas: 14 del
  servicio y 8 del store).
- `npm run build`: **sin errores**; bundle inicial de 142.61 kB (gzip 50.95 kB)
  y chunk de pdf-lib de 428.46 kB. La PWA precacheó 17 entradas.
- `npm run lint`: **sin hallazgos**.
- `npm run preview -- --port 4178`: **HTTP 200**.
- Revisión visual a 360 px y prueba en un Galaxy A33 real: **No verificado**
  desde el repositorio. Los correos de las pruebas son ficticios
  (`persona@ejemplo.com`).

## 9. Hito 8 — Generación de ZIP y descarga

**Fecha:** 7 de noviembre de 2026. **Commit del código:** `4cb3ceb`.

> **Corrección del Hito 8.1:** esta sección describía un botón **Compartir**
> con la Web Share API. En el Galaxy A33 (Chrome en Android) no compartía
> archivos ZIP, así que el Hito 8.1 lo retiró por completo. El flujo vigente es
> **Generar ZIP → Descargar ZIP → Abrir Gmail con el correo listo → adjuntar el
> ZIP manualmente**. Ver la sección 9.1.

### Resultado funcional

- **Resumen previo** (`ZipSummary.vue`) con la lista final de archivos, su
  nombre definitivo, el documento asignado («Sin asignar» cuando aplica), el
  tamaño total, el nombre del ZIP y las advertencias. Las advertencias nunca
  bloquean; solo bloquean **no tener archivos incluidos** y las **colisiones de
  nombres** (comparadas sin distinguir mayúsculas). Cada colisión ofrece el
  botón «Agregar sufijo (2)», que reutiliza `workspace.addSuffixToName`.
- **Inclusión por archivo:** cada tarjeta tiene la casilla **«Incluir en el
  ZIP»**, activada por defecto para todos (asignados y sin asignar). Desmarcarla
  excluye el archivo sin quitarlo del área de trabajo.
- **Imagen convertida:** en el ZIP va solo el PDF; la imagen original guardada
  en `convertedFrom` no se empaqueta.
- **Generar ZIP** procesa los archivos de uno en uno con progreso «Generando
  ZIP… N de M · nombre». Usa `fflate` con `ZipPassThrough` (nivel 0) para PDF,
  JPEG, PNG y formatos ya comprimidos, y `ZipDeflate` nivel 6 para XML y texto.
  Los nombres van en UTF-8 y la fecha de cada entrada usa `lastModified` o la
  fecha actual.
- **Descargar ZIP** siempre está disponible (también antes de generar: genera
  primero) y usa `<a download>` + `URL.createObjectURL`, con
  `revokeObjectURL` diferido. El envío se completa abriendo Gmail con el correo
  listo y adjuntando el ZIP descargado. *(El Hito 8 incluía además un botón
  Compartir con la Web Share API; se retiró en el Hito 8.1, ver sección 9.1.)*
- **Barra fija inferior** con las acciones Generar ZIP → Descargar ZIP → Abrir
  Gmail con el correo listo, con `padding` de área segura. La acción principal
  cambia según el momento: Generar si no hay ZIP vigente; Descargar si está
  listo.
- La tarjeta de ZIP repite **Para**, **CC** y **Asunto** con botones de copiar y
  ofrece **Abrir Gmail con el correo listo** (el `mailto:` del formulario de
  correo, renombrado en el Hito 8.1).
- **Empezar de nuevo** (con confirmación) vacía archivos, checklist, CFDI,
  correo editado y ZIP, revoca los object URLs y **conserva el cliente**.
- **ZIP desactualizado:** si después de generarlo cambian archivos, nombres,
  inclusión, XML, cliente o nombre del ZIP, el estado pasa a `stale` y se pide
  regenerar. «Deshacer conversión» sigue disponible siempre y deja el ZIP
  obsoleto en lugar de bloquearse.

### Archivos

Nuevos en `4cb3ceb`: `src/services/zipPlan.ts` y su prueba (8 pruebas),
`src/services/zip.ts` y su prueba (7), `src/services/share.ts` y su prueba (8,
**eliminados en el Hito 8.1**), `src/stores/zip.ts` y su prueba (10),
`src/components/ZipSummary.vue` y `src/components/ZipActions.vue`.

Modificados: `src/types/workspace.ts` (`includedInZip`),
`src/services/workspace.ts`, `src/stores/workspace.ts` (`setFileIncluded`, se
eliminó `markZipGenerated`), `src/stores/session.ts` (`resetDelivery`),
`src/stores/cfdi.ts` y `src/stores/email.ts` (`reset`/`resetFromClient`),
`src/components/FileCard.vue`, `WorkspacePanel.vue`, `EmailForm.vue`,
`src/App.vue`, `src/assets/styles/main.css`, `package.json` y
`package-lock.json`.

### Decisiones

- **`zipPlan.ts` es puro**: recibe archivos, documentos, marcas, plantilla,
  correo y si hay CFDI; devuelve `{ entries, totalSize, zipName, warnings,
  blockers, collisions }`. No depende de Vue ni Pinia.
- **Nombre del ZIP:** `renderZipFileName` cuando hay XML; sin XML se usa
  `paquete.zip` con advertencia. Las variables sin sustituir también advierten.
- **Firma FNV-1a de 32 bits** sobre el nombre del ZIP y las líneas ordenadas
  `nombre\0tamaño` de las entradas incluidas. Es la que detecta el estado
  `stale`; no se guarda nada en disco.
- **Streaming en lugar de armar todo en memoria:** `fflate` se importa con
  `import()` dinámico (chunk aparte de **11.30 kB**, gzip 5.17 kB) y se usa la
  API `Zip` con `ZipPassThrough`/`ZipDeflate`, cediendo el hilo entre archivos.
  Se descartó `AsyncZipDeflate` porque los XML/texto son pequeños y el flujo
  síncrono mantiene el progreso y la limpieza deterministas en el A33.
- **`includedInZip` vive en `WorkFile`** (default `true`) y se cambia con
  `setFileIncluded`; no hay persistencia.
- **`services/share.ts` (retirado en el Hito 8.1)** aislaba las decisiones de
  Web Share con un `ShareNavigator` inyectable. Se eliminó junto con sus
  pruebas porque Chrome en Android no comparte archivos ZIP.
- **Deshacer conversión no se bloquea** al generar: se eliminó
  `markZipGenerated`/`zipGenerated` porque la firma ya invalida el ZIP.

### Verificación

- `npm run test:run` (en el Hito 8): **18 archivos, 211 pruebas en verde** (se
  agregaron 33 y se ajustó la prueba obsoleta de `markZipGenerated`). Tras el
  Hito 8.1 quedan **17 archivos, 203 pruebas** (se eliminaron 8 de Compartir).
- `npm run build` (en el Hito 8): **sin errores**; bundle inicial `index-*.js`
  de **158.24 kB** (gzip 55.72 kB), chunk de `fflate` de **11.30 kB**
  (gzip 5.17 kB) y chunk de pdf-lib de 428.46 kB. La PWA precacheó las entradas
  nuevas.
- `npm run lint`: **sin hallazgos**.
- `npm run preview -- --port 4180`: **HTTP 200**.
- La generación real de un ZIP grande y el flujo completo en el **Galaxy A33**:
  **No verificado** desde el repositorio. Las pruebas cubren el ZIP con
  acentos/ñ y su lectura de vuelta, la exclusión de imágenes convertidas y la
  invalidación del store.

## 9.1. Hito 8.1 — Retiro de Compartir

**Fecha:** 7 de noviembre de 2026. **Commit del código:** `da2d4b0`.

### Motivo

En el **Galaxy A33** (Chrome en Android, app desplegada con HTTPS), el botón
**Compartir** no hacía nada: Chrome en Android no permite compartir archivos
**ZIP** con la Web Share API. Es una **hipótesis respaldada por la prueba del
usuario en el dispositivo real**; no se midió con `navigator.canShare` ni se
registró el error exacto del navegador. Decisión del usuario: retirar la función
por completo.

Flujo vigente: **Generar ZIP → Descargar ZIP → Abrir Gmail con el correo listo
→ adjuntar el ZIP manualmente** con el clip (Adjuntar archivo) desde Descargas.

### Qué se retiró

- El botón **Compartir** de la tarjeta y de la barra fija, junto con sus textos
  y mensajes (`AbortError`, `NotAllowedError`, «ZIP compartido», etc.).
- `src/services/share.ts` y `src/services/share.test.ts` (**8 pruebas**):
  `canShareZip`, `shareZipFile`, `createShareProbeFile`, `ShareNavigator`,
  `ShareOutcome` y el archivo sonda.
- No había CSS exclusivo de Compartir; `.zip-message` sigue usándose para los
  mensajes de generación y descarga.

### Ajustes de interfaz

- El botón «Abrir correo (sin adjunto)» ahora se llama **«Abrir Gmail con el
  correo listo»** (en `EmailForm.vue` y en la tarjeta del ZIP).
- Bajo las acciones se muestra: «Después de descargar el ZIP, adjúntalo en Gmail
  con el clip (Adjuntar archivo) desde Descargas.»
- La barra fija inferior ordena **Generar ZIP → Descargar ZIP → Abrir Gmail con
  el correo listo**. La acción principal cambia: Generar si no hay ZIP vigente;
  Descargar si está listo. En 360 px se acomoda en dos filas sin scroll
  horizontal (Generar/Descargar arriba; Gmail abajo a todo el ancho).

### Qué no cambió

Generación con `fflate` (niveles, progreso, UTF-8), resumen previo, bloqueos y
advertencias, inclusión por archivo, estados `idle | generating | ready |
stale | error`, invalidación por firma, descarga, copiar Para/CC/Asunto,
`mailto:`, «Empezar de nuevo» y «Deshacer conversión». Sin dependencias nuevas.

### Archivos

Eliminados: `src/services/share.ts` y `src/services/share.test.ts`.

Modificados: `src/components/ZipActions.vue`, `src/components/EmailForm.vue`,
`src/App.vue` (subtítulo «Hito 8 · ZIP y descarga»),
`src/assets/styles/main.css` (barra fija de tres acciones), `README.md` y este
documento.

### Verificación

- `npm run test:run`: **17 archivos, 203 pruebas en verde** (211 − 8 de
  Compartir; el resto sigue pasando).
- `npm run build`: **sin errores**; bundle inicial **157.26 kB**
  (gzip 55.23 kB), antes **158.24 kB** (gzip 55.72 kB): **−0.98 kB** (gzip
  −0.49 kB). El chunk de `fflate` sigue en 11.30 kB y el de pdf-lib en 428.46 kB.
- `npm run lint`: **sin hallazgos**.
- `npm run preview -- --port 4181`: **HTTP 200**.
- Búsqueda en `src/` de `share`, `canShare` y `Compartir`: **sin resultados**.
- El flujo real de descargar el ZIP y adjuntarlo en Gmail desde el Galaxy A33:
  **No verificado** desde el repositorio.

## 9.2. Hito 9 — Emparejamiento OC ↔ remisión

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
  **No verificado** desde el repositorio.

## 9.3. Hito 10 — Ayuda SAT para JRC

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
- El flujo real en el portal del SAT (captcha incluido) y en el Galaxy A33:
  **No verificado** desde el repositorio.

## 10. Decisiones técnicas vigentes

Estas convenciones deben respetarse en los hitos siguientes:

1. **Mobile-first estricto**: diseñar para 360–412 px; escritorio solo debe
   mantenerse usable. Objetivos táctiles de al menos 44 px (el checklist usa
   48 px para − / + y conserva un renglón amplio; las tarjetas de archivo usan
   botones de 44–54 px).
2. **Una sola pantalla vertical tipo wizard**, con tarjetas grandes; sin tablas
   ni arrastrar y soltar. Sin scroll horizontal.
3. **CSS propio con variables** (claro/oscuro), sin framework de UI.
4. **Vue 3 con `<script setup>` + TypeScript + Pinia**. Stores separados para
   configuración, sesión (cliente/checklist), área de trabajo (archivos), CFDI y
   correo.
5. **Lógica pura fuera de la UI**: `src/services/` no depende de Vue ni Pinia y
   devuelve estado nuevo sin mutar. Los componentes solo orquestan.
6. **Sin backend, sin base de datos y sin persistencia obligatoria**. Prioridad
   actual: cero persistencia. No usar `localStorage` como fuente de verdad.
7. **`src/data/clients.json` es la fuente de verdad de los perfiles**. Agregar
   un cliente nuevo debe requerir solo editar el JSON. La validación no lanza
   excepciones y muestra errores en español con la ruta del problema.
8. **Herencia de `defaults`** para `cc`, `subjectTemplate`, `body` y
   `zipNameTemplate`; `showSatHelper` es `false` salvo que el cliente lo active.
9. **Checklist manual y permisivo**: la app no adivina qué archivo es cada cosa;
   el usuario asigna. `required` solo advierte y nunca bloquea el ZIP.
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
    mano no se sobrescribe en recálculos posteriores (implementado en el
    Hito 7).
13. **Textos visibles en español (México)**; nombres técnicos y comentarios
    internos pueden ir en inglés.
14. **PWA estática con HTTPS**. `VITE_BASE_PATH` controla la subruta de Vite y
    del manifest. El service worker usa `autoUpdate`.
15. **Dependencias mínimas y justificadas**. Las librerías pesadas previstas
    (`pdf-lib`, `fflate`) deben cargarse con import dinámico cuando se usen.
16. **Pruebas unitarias con Vitest para lógica pura** (validación, checklist,
    CFDI, plantillas, renombrado, colisiones y emparejamiento). Usar fixtures
    ficticios; nunca documentos fiscales ni correos reales.
17. **Antes de cerrar un hito**: `npm run build` sin errores y `npm run lint`
    limpio. Commits pequeños y descriptivos.
18. **Nombres de archivo**: `WorkFile` guarda `baseName`, `nameExtension` y
    `nameOrigin`; el nombre final **siempre** se deriva con `finalNameOf`
    (`baseName + nameExtension`) y nunca se guarda por separado. El usuario solo
    edita la base. Las colisiones se comparan sin distinguir mayúsculas sobre
    todos los archivos del área y solo advierten; el sufijo `(2)`, `(3)`… se
    aplica cuando el usuario lo pide.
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
    «Copiado». Se reutiliza en el Hito 7 y debe reutilizarse en el Hito 10 en
    lugar de duplicar lógica.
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
    el total ni para el futuro ZIP.
25. **Límites y página**: `MAX_LONG_EDGE = 2000`, `JPEG_QUALITY = 0.8`, página
    A4 vertical u horizontal según la proporción, margen de 24 pt y centrado.
    Las constantes viven en `config/imageToPdf.ts`.
26. **Solo JPEG y PNG**: HEIC/HEIF y otros formatos muestran un aviso claro y no
    se convierten; no se agregan decodificadores. Una conversión a la vez.
27. **Deshacer conversión** restaura el original y está disponible **siempre**
    (se eliminó el bloqueo `markZipGenerated` del Hito 8: deshacer deja el ZIP
    en estado `stale`). Restaurar el nombre original conserva la extensión
    actual (`.pdf`).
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
32. **`fflate` con import dinámico**: es la única dependencia de ejecución nueva
    del Hito 8. Se usa la API `Zip` con `ZipPassThrough` (nivel 0) para
    PDF/JPEG/PNG y `ZipDeflate` nivel 6 para XML/texto, procesando un archivo a
    la vez con progreso. Los nombres van en UTF-8 y la fecha de entrada usa
    `lastModified` o la fecha actual.
33. **Estado del ZIP con firma**: `stores/zip.ts` usa
    `idle | generating | ready | stale | error` y guarda el `File`, la firma y
    el progreso. La firma
    es FNV-1a de 32 bits sobre el nombre del ZIP y las líneas ordenadas
    `nombre\0tamaño` de las entradas incluidas; si cambia cualquier cosa que
    afecte al paquete, el estado pasa a `stale`. El ZIP se libera al cambiar de
    cliente o con `reset()`. Sin persistencia.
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
    perfil sin esos campos se comporta como antes (Hito 9).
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

## 11. Limitaciones y pendientes conocidos

- **HEIC/HEIF** se detecta y se conserva, pero no se previsualiza ni se
  convierte; la tarjeta muestra un aviso para usar JPEG o PNG. No se agregó un
  decodificador HEIC.
- **Conversión imagen → PDF**: implementada en el Hito 6. La UI convierte una
  imagen a la vez; `convertImagesToPdf` ya acepta un arreglo, pero juntar varias
  imágenes en un PDF queda para una fase posterior.
- **Deshacer conversión**: implementado en el Hito 6 y disponible siempre. Si
  se deshace después de generar el ZIP, el ZIP no se borra: queda `stale` y hay
  que regenerarlo.
- El aviso de **25 MB** es informativo: el resumen del ZIP advierte cuando el
  total incluido supera ese tamaño, pero no bloquea. Gmail podría rechazar el
  adjunto; la app no lo comprueba.
- **Colisiones de nombres**: el resumen previo **bloquea** la generación hasta
  que el usuario aplique el sufijo `(2)`, `(3)`… desde el mismo resumen. Las
  tarjetas siguen advirtiendo antes de llegar al ZIP.
- **Correo editable**: implementado en el Hito 7. Para, CC y Asunto se editan
  en pantalla y el asunto manual no se sobrescribe. El `mailto:` sigue sin
  adjuntar el ZIP; el archivo se descarga desde la tarjeta «ZIP y envío» y se
  adjunta manualmente en Gmail.
- **Ayuda SAT de JRC**: implementada en el Hito 10. El portal se abre en una
  pestaña nueva y los datos se copian del XML; la consulta, el captcha y la
  descarga del PDF los hace el usuario. El flujo real en el portal del SAT y en
  el Galaxy A33 queda **No verificado** desde el repositorio.
- **Lectura de XML**: implementada en el Hito 5. Solo se lee el archivo asignado
  a un documento `isCfdiSource`; si el archivo no es XML o está mal formado se
  muestra el error y no se bloquea el resto del flujo.
- Los **avisos de configuración** se muestran de forma global; incluyen, por
  ejemplo, clientes con `to` vacío aunque no sea el cliente activo.
- **Hito 11 no iniciado**: falta el pulido PWA y las pruebas en dispositivo.
- La revisión visual del Hito 2 a 360 × 800, la del Hito 3 a 360 px, la del
  Hito 4 a 360 px, la del Hito 5 a 360 px, la del Hito 6 a 360 px, la del
  Hito 7 a 360 px, la del Hito 8 a 360 px, la del Hito 8.1 a 360 px, la del
  Hito 9 a 360 px, la del Hito 10 a 360 px y las pruebas en un Galaxy A33 real:
  **No verificado** desde el repositorio.
- **Emparejamiento OC ↔ remisión**: implementado en el Hito 9. Queda **No
  verificado** en el dispositivo el flujo real con 8 OCs y 8 remisiones, sobre
  todo la legibilidad de los desplegables y del panel a 360 px. Las pruebas
  cubren la lógica pura y del store con archivos ficticios.
- **Compartir retirado**: Chrome en Android no compartía el ZIP con la Web
  Share API en el Galaxy A33. La app ya no ofrece Compartir; el usuario descarga
  el ZIP y lo adjunta a mano en Gmail. El flujo manual completo en el
  dispositivo sigue **No verificado** desde el repositorio.
- **ZIP grande en el teléfono**: no se midió el rendimiento real con 8 OCs y 8
  remisiones en el A33. `fflate` procesa un archivo a la vez, pero la memoria
  disponible no se verificó.
- La conversión real (canvas + pdf-lib) no se ejecutó desde el repositorio; las
  pruebas cubren la lógica pura y las transiciones del store con un convertidor
  falso. Falta probarla en el teléfono con fotos reales.
- Los archivos, sus object URLs, los datos del XML y las ediciones del correo
  **no sobreviven a una recarga** (decisión de cero persistencia); al recargar
  hay que volver a cargarlos y escribirlos. Los nombres editados tampoco se
  persisten.
- La afirmación del Hito 1 sobre haber trabajado sin repositorio Git no se
  puede comprobar retroactivamente; solo se verificó el contenido de los
  commits actuales.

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
npx vitest run src/services/checklist.test.ts
npx vitest run src/services/cfdi.test.ts
npx vitest run src/services/imageToPdf.test.ts
npx vitest run src/services/emails.test.ts
npx vitest run src/stores/email.test.ts
npx vitest run src/services/zipPlan.test.ts
npx vitest run src/services/zip.test.ts
npx vitest run src/stores/zip.test.ts
npx vitest run src/services/pairing.test.ts
npx vitest run src/stores/pairing.test.ts
npx vitest run src/services/satHelper.test.ts

# Build para GitHub Pages bajo subruta
VITE_BASE_PATH=/packerium/ npm run build

# Historial y estado
git log --oneline --stat
git status --short
```

## 13. Instrucciones de mantenimiento de este documento

Al terminar cada hito:

1. Agregar una sección nueva `## Hito N — Título` **sin borrar las anteriores**.
   Si un dato anterior cambió, corregirlo y dejar una nota breve de la
   corrección.
2. Incluir, como mínimo:
   - Fecha y commit del hito.
   - Alcance y resultado funcional.
   - Archivos nuevos y modificados (verificados contra `git show --stat`).
   - Modelo de datos, decisiones y convenciones nuevas.
   - Comandos de verificación ejecutados y su resultado.
3. Actualizar la tabla de **Estado actual** y el **siguiente pendiente**.
4. Mover a esta sección los pendientes que se hayan resuelto y agregar los
   nuevos.
5. Si algo no se pudo comprobar, escribir explícitamente **No verificado**; no
   deducirlo.
6. Antes de hacer commit, ejecutar `npm run test:run`, `npm run build` y
   `npm run lint`, y anotar el resultado.
7. Hacer un commit separado, por ejemplo
   `docs: actualizar PROGRESS.md (Hito N)`.
8. No incluir documentos fiscales reales, XML reales ni correos reales en este
   documento ni en las pruebas; usar únicamente fixtures ficticios.
