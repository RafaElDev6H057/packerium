# PROGRESS — Empaquetador de entregas

> Seguimiento de los hitos de `AGENTS.md` (sección 14). Última revisión:
> **5 de noviembre de 2026**, sobre la rama `main`, commit `159ad2e`.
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
| 3 | Carga de archivos y asignación a slots, miniaturas y vista de archivos | **Siguiente** |
| 4 | Renombrado mixto | No iniciado |
| 5 | Lectura de XML (CFDI) | No iniciado |
| 6 | Conversión imagen → PDF | No iniciado |
| 7 | Correo editable | No iniciado |
| 8 | Generación de ZIP y compartir | No iniciado |
| 9 | OSSA: emparejamiento OC ↔ remisión | No iniciado |
| 10 | Ayuda SAT para JRC | No iniciado |
| 11 | Pulido PWA, pruebas en dispositivo, README y despliegue | No iniciado |

**Siguiente pendiente: Hito 3 — Carga de archivos y asignación a slots.**

### Verificación realizada al crear este documento

- `npm run test:run`: **4 archivos de prueba, 36 pruebas, todas en verde**.
- `npm run build`: **sin errores** (`vue-tsc --noEmit` + `vite build`); la PWA
  generó el service worker y precacheó 16 entradas.
- `npm run lint`: **sin hallazgos**.
- `npm run preview`: respondió **HTTP 200** en `http://localhost:4173/`.
- Repositorio Git inicializado, rama `main`, árbol de trabajo limpio.
- Historial: `e5f8b2c` (*Initial commit*) y `159ad2e` (*Hito 2: selección de
  cliente y checklist manual*).

### Aclaración sobre el historial Git

El resumen del Hito 1 indicaba que en ese momento **no existía repositorio
Git**. Eso ya no describe el estado actual: el repositorio está inicializado y
el commit inicial `e5f8b2c` contiene el Hito 1 (además de `AGENTS.md`, README,
configuración y assets iniciales). El commit `159ad2e` contiene únicamente los
cambios del Hito 2 (15 archivos, +1223/−70).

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

## 4. Decisiones técnicas vigentes

Estas convenciones deben respetarse en los hitos siguientes:

1. **Mobile-first estricto**: diseñar para 360–412 px; escritorio solo debe
   mantenerse usable. Objetivos táctiles de al menos 44 px (el checklist usa
   48 px para − / + y 56 px de alto para el renglón).
2. **Una sola pantalla vertical tipo wizard**, con tarjetas grandes; sin tablas
   ni arrastrar y soltar. Sin scroll horizontal.
3. **CSS propio con variables** (claro/oscuro), sin framework de UI.
4. **Vue 3 con `<script setup>` + TypeScript + Pinia**. Stores de sesión y de
   configuración separados.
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
10. **`SlotEntry.fileId` es el punto de extensión para el Hito 3**. Mantener la
    forma `{ id, fileId }` y la regla «un slot múltiple está listo desde su
    primer elemento».
11. **Plantillas**: variables admitidas `{uuidSuffix}`, `{uuid}`,
    `{rfcEmisor}`, `{rfcReceptor}` y `{clientName}`; `{pairedBaseName}` solo en
    `autoRenameTemplate`. El asunto editado a mano no debe sobrescribirse en
    recálculos posteriores (se implementará en el Hito 7).
12. **Textos visibles en español (México)**; nombres técnicos y comentarios
    internos pueden ir en inglés.
13. **PWA estática con HTTPS**. `VITE_BASE_PATH` controla la subruta de Vite y
    del manifest. El service worker usa `autoUpdate`.
14. **Dependencias mínimas y justificadas**. Las librerías pesadas previstas
    (`pdf-lib`, `fflate`) deben cargarse con import dinámico cuando se usen.
15. **Pruebas unitarias con Vitest para lógica pura** (validación, checklist,
    CFDI, plantillas, renombrado, colisiones y emparejamiento). Usar fixtures
    ficticios; nunca documentos fiscales ni correos reales.
16. **Antes de cerrar un hito**: `npm run build` sin errores y `npm run lint`
    limpio. Commits pequeños y descriptivos.

## 5. Limitaciones y pendientes conocidos

- Las marcas actuales son **manuales**: no representan archivos reales ni
  tienen miniatura, vista previa, renombrado ni conversión.
- **Hito 3**: al integrar archivos hay que asignar `fileId` a `SlotEntry`,
  mantener `calculateProgress` y la regla «múltiple listo desde el primer
  elemento», y decidir/documentar cómo conviven las marcas manuales con los
  archivos asignados.
- **Correo editable**: pendiente para el Hito 7. Hoy Para, CC y Asunto son de
  solo lectura.
- **Sustitución de `{uuidSuffix}` en el asunto**: pendiente para el Hito 5.
  Hoy se muestra la plantilla literal.
- **Ayuda SAT de JRC**: pendiente para el Hito 10. `showSatHelper` ya está en el
  JSON, pero la interfaz todavía no la usa.
- Los **avisos de configuración** se muestran de forma global; incluyen, por
  ejemplo, clientes con `to` vacío aunque no sea el cliente activo.
- **Hitos 3 a 11 no iniciados**: no hay carga de archivos, asignación real,
  renombrado, lectura de XML, conversión imagen → PDF, correo editable, ZIP,
  emparejamiento OC ↔ remisión ni ayuda SAT.
- La revisión visual del Hito 2 a 360 × 800 y las pruebas en un Galaxy A33
  real: **No verificado** desde el repositorio.
- La afirmación del Hito 1 sobre haber trabajado sin repositorio Git no se
  puede comprobar retroactivamente; solo se verificó el contenido de los
  commits actuales.

## 6. Comandos útiles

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

# Build para GitHub Pages bajo subruta
VITE_BASE_PATH=/packerium/ npm run build

# Historial y estado
git log --oneline --stat
git status --short
```

## 7. Instrucciones de mantenimiento de este documento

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
