# AGENTS.md — Empaquetador de entregas (PWA mobile-first, Vue 3, sin backend)

> **Estado del proyecto:** los hitos 1 a 11, el **refactor visual 12A + 12B** (pantalla principal compacta, paneles tipo hoja inferior y tarjetas de archivo compactas) y el **Hito 13** (auto-asignación de XML y factura por UUID, en la rama `docs-pulido`, commit `6fb1454`) están completos. **`docs/PROGRESS.md` es la fuente de verdad** sobre lo implementado y verificado; si este documento contradice `PROGRESS.md`, manda `PROGRESS.md`. Las secciones de plan (hitos, criterios de aceptación y fuera de alcance) se conservan como contexto histórico.
>
> Documento de contexto e instrucciones para un agente de IA (OpenCode). Léelo COMPLETO antes de escribir código. Nada de lo descrito aquí es opcional salvo que se indique. Si algo es ambiguo, NO inventes: deja un `TODO` documentado y continúa con la opción más simple y reversible.
>
> Documentos de apoyo: **`docs/PROGRESS.md`** (estado verificado, decisiones, limitaciones e historial de commits), **`docs/UI-MIGRACION.md`** (inventario del refactor visual 12A/12B) y **`README.md`** (uso, configuración de clientes y despliegue).

---

## 1. Contexto y problema

El usuario (desarrollador, hispanohablante, Fresnillo, Zacatecas, MX) hace entregas a distintas empresas ("clientes") y por cada entrega debe enviar por correo un paquete de archivos: **factura (PDF), XML de la factura, remisión, orden de compra** y, según el cliente, más documentos.

Flujo manual actual (lo que se quiere automatizar):
1. Descargar los archivos.
2. Convertir la remisión (normalmente una imagen) a PDF.
3. Renombrar archivos.
4. Comprimir todo en un ZIP.
5. Enviarlo por Gmail al correo del cliente.

Esto se hace a diario y cansa. Se construirá una **aplicación web instalable (PWA), mobile-first, 100 % del lado del cliente**, usada **casi exclusivamente desde un Samsung Galaxy A33 (Android, Chrome) con Gmail**.

## 2. Restricciones no negociables

- **Solo frontend.** Sin backend, sin base de datos, sin SQLite, sin servicios de terceros para procesar archivos. Todo el procesamiento ocurre en el navegador; ningún documento fiscal sale del dispositivo.
- **Stack:** Vue 3 (Composition API, `<script setup>`), Vite, **TypeScript
  estricto** (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`,
  `noUnusedParameters`), Pinia y `vite-plugin-pwa`. **CSS propio con variables**
  (claro/oscuro), **sin Tailwind** ni frameworks de UI. No se usa Vue Router: la
  app es una sola pantalla con paneles.
- **Mobile-first estricto:** se diseña primero para ~360–412 px de ancho; escritorio es secundario (solo que no se rompa).
- **Los perfiles de cliente viven en un JSON dentro del proyecto** (`src/data/clients.json`), NO en `localStorage` como fuente de verdad (Safari/otros navegadores pueden purgar almacenamiento; además el usuario edita el JSON). Ver sección 6.
- **Nada se persiste obligatoriamente.** Si se guarda algo (p. ej. última edición de correos), debe ser opcional y no crítico. Prioridad actual: cero persistencia.
- **Idioma de la interfaz: español (México).** Código y comentarios: nombres técnicos en inglés está bien; textos visibles al usuario en español.
- Código limpio, mantenible, con convenciones explícitas, componentes pequeños, lógica separada de la UI (composables/servicios). El usuario valora arquitectura clara y archivos bien organizados.

## 3. Librerías y versiones vigentes

Versiones reales tomadas de `package.json` (verificar al instalar; no se agregan
dependencias sin justificarlo).

| Necesidad | Librería / versión real | Notas |
|---|---|---|
| UI | `vue` ^3.5.45 + `pinia` ^4.1.0 | Composition API y `<script setup>`; sin Vue Router. |
| Build | `vite` ^8.3.6 + `typescript` ~5.9.3 | `vue-tsc --noEmit` + `vite build`; TypeScript estricto. |
| ZIP en navegador | `fflate` ^0.8.3 | `ZipPassThrough` (nivel 0) para PDF/JPEG/PNG y `ZipDeflate` nivel 6 para XML/texto; import dinámico. |
| Imagen → PDF | `pdf-lib` ^1.17.1 | Una imagen por página; A4 con margen de **24 pt**; import dinámico. |
| Parseo XML | `DOMParser` nativo | Sin librerías extra; resolver por namespace/`localName`. |
| PWA | `vite-plugin-pwa` ^2.0.0 | Manifest + service worker en modo **`prompt`**. |
| Vista previa PDF | `URL.createObjectURL` | Se abre en pestaña/visor del sistema; no se agregó `pdfjs-dist`. |
| Reducción de imágenes | Canvas nativo | `createImageBitmap` + `canvas.toBlob`; **lado largo máximo 2000 px** y **calidad JPEG 0.8**. |
| Pruebas | `vitest` ^5.1.0 + `happy-dom` ^21.0.4 | `happy-dom` solo como devDependency y por archivo. |
| Lint | `eslint` ^10.14.0 + `typescript-eslint` ^8.72.1 | `npm run lint` sin hallazgos. |

## 4. Flujo de usuario (pantalla principal compacta + paneles)

Una pantalla principal corta y enfocada en el trabajo del día, con los detalles operativos en **paneles reutilizables tipo hoja inferior** (BottomSheet). Objetivos táctiles de al menos 44 px. Sin tablas ni arrastrar y soltar.

De arriba hacia abajo, la pantalla principal tiene:

1. **Encabezado compacto:** nombre de la app, selector de cliente y botón **Menú**. Al elegir cliente se carga su perfil (documentos, correos y asunto); si hay trabajo en curso, se pide la confirmación nativa de siempre.
2. **Franja de progreso** de una línea («X de Y documentos listos», faltantes y bloqueos) que abre el panel **Documentos**.
3. **Acciones de carga:** **Agregar archivos** (`<input type="file" multiple>`) y **Tomar foto** (`capture="environment"`). Los archivos aparecen en **tarjetas compactas** (miniatura o ícono de 48–56 px, nombre final a dos líneas, tamaño y selector de documento), agrupadas en **Sin asignar** y un grupo por documento. Cada tarjeta muestra **Renombrar** y **Convertir a PDF**/**Deshacer conversión** siempre visibles, e insignias cortas de estado; lo secundario vive en **Más opciones (⋯)**.
4. **Chips de herramientas:** **Documentos**, **Correo** (`Para N · CC N`), **Datos del XML** o **XML y SAT**, **Resumen del ZIP** e **Emparejar** solo si el perfil declara `pairsWith`. Cada chip resume su estado con insignias (faltantes, avisos ámbar, bloqueos rojos). Los perfiles con `showSatHelper` usan un único panel **XML y SAT**, sin duplicar los campos del UUID ni los RFC.
5. **Línea de aviso crítico:** si el ZIP está bloqueado, un solo renglón con **Revisar** que abre el panel **Resumen del ZIP**.
6. **Barra fija inferior:** acción primaria alterna **Generar ZIP** / **Descargar ZIP**, acción secundaria **Abrir Gmail con el correo listo** y una línea de estado del paquete (listo, desactualizado, bloqueado). No hay botón Compartir.
7. **Menú:** **Empezar de nuevo** (misma confirmación nativa), avisos de configuración con contador e insignia, búsqueda de actualización de la app con su versión, y **Cómo se usa** en 4–5 pasos (incluye la nota de privacidad).

Fuera del flujo, en la parte superior, viven los **avisos flotantes** de actualización de la PWA y de error global. No bloquean la pantalla, se pueden descartar y no tapan la barra fija ni los paneles.

Dentro de los paneles se conservan todas las funciones ya descritas en las secciones siguientes:

- **Documentos** (manual, con dos excepciones deterministas): cada documento del perfil es un **espacio (slot)**; el usuario **asigna manualmente** cada archivo. La app solo asigna sola el **XML** al documento `isCfdiSource` libre y la **factura PDF** al documento `matchCfdiUuid` cuando el nombre original coincide con el UUID del CFDI (Hito 13); nunca sobrescribe una asignación ni insiste tras un desasignado manual. Los slots pueden quedar vacíos: el checklist muestra qué falta, pero **no bloquea**.
- **Por archivo:** la tarjeta compacta muestra miniatura o ícono, nombre final, tamaño y selector de documento; **Renombrar** (sección 7) y **Convertir/Deshacer PDF** (sección 11) están siempre visibles. **Más opciones** agrupa incluir en el ZIP, abrir, restaurar nombre, usar nombre automático, sufijo y quitar con confirmación.
- **Datos del XML** o **XML y SAT** (secciones 5.4 y 8): datos extraídos con botones de copiar.
- **Correo** (sección 9): destinatarios, CC y asunto precargados, **siempre editables**.
- **Resumen del ZIP** (sección 10): única ubicación de las advertencias completas, archivos incluidos, bloqueos y botones de sufijo; **Generar/Descargar** y **Abrir Gmail** viven en la barra fija.
- **Emparejar** (sección 5.2): solo para perfiles con `pairsWith`.

Los paneles miden como máximo **92 dvh**, tienen scroll interno, título y **Cerrar** (≥44 px), scrim, foco, `Escape`, cierre con el gesto/tecla Atrás de Android y bloqueo del scroll de fondo. Solo hay un panel abierto a la vez y el borrador del correo se conserva al cambiar de panel; al cambiar de cliente los paneles se cierran y el estado visual se reinicia con «Empezar de nuevo».

**Regla de repeticiones:** cada dato tiene una sola ubicación principal. Las advertencias completas viven solo en **Resumen del ZIP**; los nombres finales, en la tarjeta y el resumen; el UUID/RFC, solo en **Datos del XML**; el estado del ZIP, solo en la barra fija; el progreso, en la franja y **Documentos**; el correo, en su panel. Los paneles no repiten su `<h2>` porque el encabezado de la hoja ya lo muestra. La única excepción intencional es el panel **Emparejar**, que conserva nombres y avisos porque los necesita para emparejar.

## 5. Clientes (datos a cargar en el JSON)

> **Correos de ejemplo:** los correos que aparecen en este documento son
> **ficticios**, solo para ilustrar el formato. El `src/data/clients.json` real
> contiene los correos de contacto de cada cliente; no se copian aquí.

Reglas comunes a TODOS los clientes:
- **CC siempre presente.** CC por defecto: `yopongotambien@gmail.com` (editable en pantalla). Aplica a todos los clientes.
- **Asunto por defecto:** `BARLET - {uuidSuffix}` donde `{uuidSuffix}` es la parte del UUID después del último guion (sección 8).
- **Cuerpo del correo:** solo el ZIP adjunto (sin texto adicional por ahora).
- **Nombre del ZIP:** `{uuidSuffix}.zip` (solo eso, sin prefijo de cliente).
- Correos y asunto se **precargan** desde el JSON pero **siempre son editables** en la UI. Puede haber **más de un destinatario "Para"**.

### 5.1 Pipas Ledesma (`pipas-ledesma`)
- Documentos: Factura, XML, Orden de compra, Remisión (4, todos de cantidad 1).
- Para: `yolopongoeneljson@gmail.com`
- CC: `yopongotambien@gmail.com`
- Asunto: `BARLET - {uuidSuffix}`
- Nota: la remisión que entrega es "sellada" (firmada); suele ser imagen que se convierte a PDF.

### 5.2 OSSA (`ossa`)
- Documentos: Factura, XML, **Órdenes de compra (múltiples)**, **Remisiones (múltiples)**.
- Correos "Para": el `clients.json` real ya incluye los destinatarios de OSSA; se editan en pantalla y aquí se muestran solo ejemplos ficticios. CC por defecto igual que los demás.
- Asunto: `BARLET - {uuidSuffix}`
- **Regla especial de emparejamiento OC ↔ Remisión (crítica y genérica):**
  - Un pedido puede traer N órdenes de compra (p. ej. 8, o 5…) y normalmente N remisiones.
  - Normalmente el número de OCs = número de remisiones, **pero NO es obligatorio** (una OC puede tener 2 remisiones; el sistema es permisivo). Si el conteo no coincide, mostrar **aviso informativo, nunca bloqueo**.
  - Cada remisión se **empareja manualmente** con una OC mediante un desplegable (en la tarjeta de la remisión, elegir "OC a la que pertenece"). Varias remisiones pueden apuntar a la misma OC.
  - Al emparejar, la remisión se **renombra automáticamente** a: `Remision {nombre-base-de-la-OC}` + extensión de la remisión (la final, p. ej. `.pdf` si se convirtió). Ejemplo: OC llamada `OC-123.pdf` → remisión `Remision OC-123.pdf`.
  - Si dos remisiones apuntan a la misma OC, evitar colisión de nombres añadiendo sufijo incremental legible según el **orden de emparejamiento**: `Remision OC-123 (2).pdf`, `(3)`… Los sufijos se recalculan al desemparejar.
  - El nombre automático se recorta si excede el **límite de 120 caracteres** de la base, con un aviso claro; se recorta primero la parte de la OC.
  - **«Emparejar por orden de carga»** pide confirmación y solo completa parejas libres, sin sobrescribir las existentes.
  - Si luego se renombra la OC, las remisiones emparejadas deben **actualizar su nombre** automáticamente (nombre derivado/reactivo), salvo que el usuario haya editado manualmente ese nombre. La edición manual **conserva la pareja** pero corta el seguimiento del nombre de la OC; **«Usar nombre automático»** lo reactiva.
  - El usuario necesita **ver los archivos dentro de la app** (miniatura/visor) para identificar qué OC corresponde a qué remisión.
  - El mecanismo se activa solo con `pairsWith` + `autoRenameTemplate` en el JSON, así que cualquier cliente futuro puede usarlo sin tocar código.

### 5.3 Dicom (`dicom`)
- Documentos: Factura, XML, Orden de compra, Remisión (4).
- Correos "Para": el `clients.json` real ya incluye los destinatarios de Dicom. CC igual que los demás.
- Asunto: igual que los demás (`BARLET - {uuidSuffix}`).

### 5.4 JRC (`jrc`)
- Documentos: Factura, XML, Orden de compra, Constancia de recepción, Cotización, **Remisión (puede haber varias)**, **Consulta de verificación de comprobantes fiscales (SAT)**.
- Correos "Para": el `clients.json` real ya incluye los destinatarios de JRC. CC igual que los demás.
- Asunto: igual que los demás.
- **Constancia SAT / Consulta de verificación:** el usuario la obtiene manualmente en el portal del SAT (hay captcha; **NO se automatiza**). La app solo ayuda:
  - Botón/entrada rápida que abre `https://verificacfdi.facturaelectronica.sat.gob.mx/` en una pestaña nueva (`target="_blank"`, `rel="noopener noreferrer"`).
  - Muestra, con botón de copiar individual, **RFC Emisor, RFC Receptor y folio (UUID completo)**, extraídos del XML cargado (sección 8). El usuario los pega en el portal.
  - Después, el usuario sube el archivo resultante (descargado del SAT) y lo asigna al slot correspondiente.
  - Esta ayuda del SAT se muestra **solo en perfiles que la requieran** (flag en el JSON, ver sección 6); el flag puede activarse para otros clientes en el futuro.

> El sistema debe quedar preparado para **cualquier cliente nuevo** solo editando el JSON, sin tocar código.

## 6. Esquema del JSON de clientes (`src/data/clients.json`)

El agente debe definir tipos TypeScript equivalentes y **validar el JSON al cargar** (mensaje claro en pantalla si está mal formado). Esquema propuesto (los correos del ejemplo son **ficticios**; el `clients.json` real contiene los de cada cliente):

```json
{
  "version": 1,
  "defaults": {
    "cc": ["yopongotambien@gmail.com"],
    "subjectTemplate": "BARLET - {uuidSuffix}",
    "body": "",
    "zipNameTemplate": "{uuidSuffix}"
  },
  "renameSuggestions": ["FIRMA REM", "FIRMA FAC", "FIRMA OC", "REMISION"],
  "satVerifyUrl": "https://verificacfdi.facturaelectronica.sat.gob.mx/",
  "clients": [
    {
      "id": "pipas-ledesma",
      "name": "Pipas Ledesma",
      "to": ["yolopongoeneljson@gmail.com"],
      "cc": ["yopongotambien@gmail.com"],
      "subjectTemplate": "BARLET - {uuidSuffix}",
      "showSatHelper": false,
      "documents": [
        { "key": "factura", "label": "Factura", "kind": "pdf", "required": true, "multiple": false, "matchCfdiUuid": true },
        { "key": "xml", "label": "XML de la factura", "kind": "xml", "required": true, "multiple": false, "isCfdiSource": true },
        { "key": "oc", "label": "Orden de compra", "required": true, "multiple": false },
        { "key": "remision", "label": "Remisión", "required": true, "multiple": false }
      ]
    },
    {
      "id": "ossa",
      "name": "OSSA",
      "to": [],
      "documents": [
        { "key": "factura", "label": "Factura", "required": true, "multiple": false, "matchCfdiUuid": true },
        { "key": "xml", "label": "XML de la factura", "required": true, "multiple": false, "isCfdiSource": true },
        { "key": "oc", "label": "Órdenes de compra", "required": true, "multiple": true },
        { "key": "remision", "label": "Remisiones", "required": true, "multiple": true, "pairsWith": "oc", "autoRenameTemplate": "Remision {pairedBaseName}" }
      ]
    },
    {
      "id": "dicom",
      "name": "Dicom",
      "to": [],
      "documents": [
        { "key": "factura", "label": "Factura", "required": true, "multiple": false, "matchCfdiUuid": true },
        { "key": "xml", "label": "XML de la factura", "required": true, "multiple": false, "isCfdiSource": true },
        { "key": "oc", "label": "Orden de compra", "required": true, "multiple": false },
        { "key": "remision", "label": "Remisión", "required": true, "multiple": false }
      ]
    },
    {
      "id": "jrc",
      "name": "JRC",
      "to": [],
      "showSatHelper": true,
      "documents": [
        { "key": "factura", "label": "Factura", "required": true, "multiple": false, "matchCfdiUuid": true },
        { "key": "xml", "label": "XML de la factura", "required": true, "multiple": false, "isCfdiSource": true },
        { "key": "oc", "label": "Orden de compra", "required": true, "multiple": false },
        { "key": "constancia", "label": "Constancia de recepción", "required": true, "multiple": false },
        { "key": "cotizacion", "label": "Cotización", "required": true, "multiple": false },
        { "key": "remision", "label": "Remisiones", "required": true, "multiple": true },
        { "key": "verificacion", "label": "Consulta de verificación de comprobantes fiscales (SAT)", "required": true, "multiple": false }
      ]
    }
  ]
}
```

Reglas del esquema:
- Un campo omitido en el cliente hereda de `defaults` (`cc`, `subjectTemplate`, `body`, `zipNameTemplate`).
- `to` y `cc` son **arreglos** (varios destinatarios soportados).
- `multiple: true` = slot repetible (N archivos).
- `required` solo afecta al checklist visual/advertencias; **nunca bloquea** generar el ZIP.
- `isCfdiSource: true` = documento del XML que alimenta el UUID y los RFC.
- `matchCfdiUuid: true` habilita la **auto-asignación de la factura** (Hito 13): un PDF sin asignar cuyo nombre original coincida con el UUID se asigna a ese documento. Debe ser de tipo `pdf` y `multiple: false`; **máximo un documento por cliente**. Si el cliente no tiene `isCfdiSource`, la validación solo advierte.
- `pairsWith` + `autoRenameTemplate` habilitan el emparejamiento (OSSA). Debe ser genérico: cualquier cliente futuro puede usarlo.
- En el `src/data/clients.json` real están los correos de contacto de **todos** los clientes (OSSA, Dicom, JRC y Pipas Ledesma incluidos). Este documento y el README usan correos ficticios como ejemplo; no copies direcciones reales a la documentación ni a las pruebas.
- Las variables de plantilla soportadas: `{uuidSuffix}`, `{uuid}`, `{rfcEmisor}`, `{rfcReceptor}`, `{clientName}`.
- Incluir en el repo un `README` corto (en español) que explique cómo editar el JSON y cómo agregar un cliente nuevo.

## 7. Renombrado de archivos (modo mixto)

- **Por defecto se respeta el nombre original** del archivo subido.
- Cada archivo permite renombrar con:
  - Un campo de texto libre (editable).
  - Un desplegable/chips de **sugerencias** tomadas de `renameSuggestions` del JSON: `FIRMA REM`, `FIRMA FAC`, `FIRMA OC`, `REMISION` (el usuario puede agregar más editando el JSON).
  - Elegir una sugerencia rellena el campo, que sigue siendo editable.
- La **extensión se conserva automáticamente** y no es editable por accidente (si se convierte imagen→PDF, la extensión pasa a `.pdf`).
- Validaciones: sin caracteres inválidos para nombres de archivo (`/ \ : * ? " < > |`), sin nombres vacíos, sin colisiones dentro del ZIP (si hay duplicado, avisar y sugerir sufijo `(2)`, `(3)`…; no sobrescribir en silencio). Las colisiones **bloquean la generación del ZIP** hasta que se resuelvan.
- Aplicar las reglas de emparejamiento automático de la sección 5.2 cuando corresponda.

## 8. Lectura del XML (CFDI)

Al cargar/asignar el XML (slot con `isCfdiSource`), parsear con `DOMParser` y extraer:

- **UUID:** atributo `UUID` del nodo `tfd:TimbreFiscalDigital`, que está dentro de `cfdi:Complemento`.
- **RFC Emisor:** atributo `Rfc` de `cfdi:Emisor`.
- **RFC Receptor:** atributo `Rfc` de `cfdi:Receptor`.
- **`uuidSuffix`:** la parte del UUID **después del último guion**. Ejemplo: UUID `XXXXXX-XXXXX-XXXXXX-ZZZZZZ` → `ZZZZZZ`. Es lo que se usa en el asunto y en el nombre del ZIP.

Notas de implementación:
- Resolver nodos por **namespace/localName** (`getElementsByTagNameNS` con `*` o comparando `localName`) en vez de depender del prefijo textual, ya que los prefijos pueden variar.
- Manejar errores: XML inválido, sin timbre, UUID sin guiones (usar el UUID completo y avisar), múltiples complementos. Mostrar mensajes claros en español.
- Mostrar en la UI, con **botón de copiar individual** (Clipboard API con fallback): `uuidSuffix` (destacado), UUID completo, RFC Emisor y RFC Receptor. El `uuidSuffix` debe quedar muy visible y fácil de copiar (se pega manualmente en el asunto de Gmail si el `mailto:` no lo prellena).
- Si el usuario carga otro XML, recalcular todo. Si se quita el XML, el ZIP usará un nombre de respaldo claro (p. ej. `paquete.zip`) y se avisará.

## 9. Correo

- Mostrar campos **Para** (uno o varios), **CC** (uno o varios) y **Asunto**, precargados del perfil y **siempre editables**. Soportar múltiples destinatarios (chips o separados por coma/espacio, con validación básica de formato).
- El asunto se calcula con la plantilla (`BARLET - {uuidSuffix}`) en cuanto hay XML; si el usuario lo edita a mano, **no sobrescribirlo** después.
- Botones de **copiar** para Para, CC y Asunto (porque Gmail no siempre rellena los destinatarios al abrir un `mailto:`).
- Cuerpo: vacío (solo el ZIP).
- Salida de envío: botón **«Abrir Gmail con el correo listo»** que abre un `mailto:` con destinatarios, CC y asunto codificados (`encodeURIComponent`); el usuario adjunta el ZIP descargado a mano. No depender de `mailto:` para adjuntos.

## 10. Generación del ZIP

- **No hay límite de archivos**: se empaqueta todo lo que esté en el área de trabajo, asignado a slots o sin asignar. Los **archivos sin asignar se incluyen por defecto** (`includedInZip: true`) y se marcan como «Sin asignar» en el resumen; el usuario puede excluirlos desde **Más opciones → Incluir en el ZIP**.
- Si un archivo imagen se **convirtió a PDF**, en el ZIP va **solo el PDF**; la imagen original **no debe aparecer** en el ZIP (sin rastro).
- Nombre del ZIP: `{uuidSuffix}.zip`.
- Usar `fflate`; nivel 0 (store) para PDF/JPEG/PNG; no bloquear la UI (procesar de forma asíncrona, mostrar progreso, procesar archivos de uno en uno para cuidar memoria en el A33).
- Mostrar un **resumen previo**: lista final de archivos con nombres definitivos, tamaño total y advertencias (faltantes del checklist, emparejamientos incompletos, tamaño > ~25 MB límite de adjuntos de Gmail). Las **colisiones de nombres** (comparadas sin distinguir mayúsculas) **bloquean** la generación en el **Resumen del ZIP** hasta aplicar el sufijo `(2)`, `(3)`…; el resto solo advierte.
- El **ZIP se invalida automáticamente** (`stale`) cuando cambia cualquier cosa que afecte al paquete: archivos, nombres finales, inclusiones, emparejamientos, nombre del ZIP o cliente. Hay que regenerarlo.
- **«Deshacer conversión» sigue disponible después de generar** el ZIP; al usarlo, el ZIP queda desactualizado en lugar de bloquear la acción.
- **Dos salidas, siempre visibles y claras:**
  1. **Descargar ZIP** (obligatorio, siempre disponible; el usuario debe poder guardar el ZIP en el teléfono). Descarga con `<a download>` + `URL.createObjectURL` y liberar la URL después (`revokeObjectURL`).
  2. **Abrir Gmail con el correo listo**: `mailto:` con Para, CC y asunto ya codificados; el usuario adjunta el ZIP descargado manualmente con el clip desde Descargas. No se usa la Web Share API (Chrome en Android no comparte archivos ZIP de forma fiable).
- Tipo MIME del ZIP: `application/zip`.

## 11. Conversión imagen → PDF

- Solo para archivos **JPEG y PNG**. HEIC/HEIF se detecta y se conserva, pero **no se previsualiza ni se convierte**: la tarjeta muestra una insignia clara. No se agregan decodificadores HEIC.
- Es **opcional y por archivo**: la tarjeta muestra el botón **Convertir a PDF**; cuando ya se convirtió, el mismo lugar muestra **Deshacer conversión** (no hay interruptor).
- Antes de crear el PDF se reduce la imagen con `config/imageToPdf.ts`: **lado largo máximo 2000 px** (`MAX_LONG_EDGE`), **calidad JPEG 0.8** (`JPEG_QUALITY`), página **A4** (`595.28 × 841.89 pt`) en vertical u horizontal según la proporción, **margen de 24 pt** (`PDF_PAGE_MARGIN_PT`) y centrado sin deformar.
- Se pinta fondo blanco (PNG transparente), se respeta la orientación EXIF con `imageOrientation: 'from-image'` y se recomprime siempre.
- Resultado: un PDF de **una página por imagen**. El nombre conserva la base actual (o el nombre editado) con extensión `.pdf`.
- Al convertir, **reemplazar** el archivo original en el área de trabajo por el PDF: el `WorkFile` cambia `file`, `size`, `extension`, `kind`, `mimeType` y `nameExtension`; el original queda solo en `convertedFrom`. La imagen ya no existe para el ZIP.
- **Deshacer conversión** está disponible siempre (restaura el original), incluso después de generar el ZIP. Si ya se generó, el ZIP queda **desactualizado** y pide regenerarse; no se bloquea la acción.
- `pdf-lib` ^1.17.1 se carga con `import()` dinámico; la lógica pura vive en `services/imageToPdf.ts` y el DOM/canvas en `services/imageToPdfBrowser.ts`.

## 12. PWA y móvil

- Manifest completo (nombre, íconos `any`/`maskable`, `display: standalone`, `lang: es-MX`, `start_url`/`scope` relativos, colores), instalable en Android desde Chrome.
- **Despliegue objetivo: Vercel en la raíz** (`base: '/'`). `VITE_BASE_PATH` sigue disponible para publicar bajo subruta (por ejemplo GitHub Pages); se aplica a `base` de Vite y al manifest. Las rutas del `index.html` son relativas.
- **Service worker en modo `prompt`** (`registerType: 'prompt'`, `skipWaiting: false`, `clientsClaim: false`): una versión nueva **nunca recarga la pestaña sola**. La app avisa «Hay una versión nueva…» con **Actualizar ahora** y **Después**; si hay archivos o marcas, actualizar pide confirmación nativa. Se busca actualización al registrar, al volver a primer plano y cada hora (mínimo 5 minutos entre comprobaciones).
- **Aviso `beforeunload` solo mientras hay archivos** (`useWorkGuard`); se retira al quitar el último o con «Empezar de nuevo». Es una red de seguridad: Chrome en Android puede ignorar el texto y a veces el diálogo.
- **Errores globales**: `main.ts` instala `app.config.errorHandler`, `window.error` y `window.unhandledrejection`; la UI muestra un aviso descartable de 12 segundos («Algo falló…») y el detalle va solo a `console.error`. Sin telemetría.
- **Precache de todos los JS** (`globPatterns: ['**/*.{js,css,html}']` con `maximumFileSizeToCacheInBytes: 5 MiB`), incluidos los chunks dinámicos de `pdf-lib` y `fflate`, para que convertir a PDF y generar el ZIP funcionen sin conexión tras la primera visita. Verificar el precache en `dist/sw.js` después de cada build.
- Optimizaciones: no cargar librerías pesadas hasta que se usen (import dinámico de `pdf-lib` y `fflate`).
- Accesibilidad básica: etiquetas, contraste suficiente, objetivos táctiles de al menos 44 px, `role="status"`/`aria-live` en avisos informativos, `role="alert"` en el error global y soporte de modo claro/oscuro.

## 13. Estructura real del proyecto

Árbol verificado con `git ls-files`. Las pruebas (`*.test.ts`) viven junto a su
módulo en `services/`, `stores/` y `composables/`; no se listan una por una.

```
AGENTS.md                  # este documento (contexto de desarrollo)
README.md                  # uso, clientes y despliegue
index.html                 # shell HTML, metadatos móviles y viewport
package.json               # scripts y versiones reales de dependencias
vite.config.ts             # Vite + PWA (manifest, modo prompt, precache)
tsconfig.json              # TypeScript estricto y alias @/
eslint.config.js           # ESLint
env.d.ts                   # tipos de Vite
src/
  main.ts                  # arranque de Vue/Pinia y errores globales
  App.vue                  # pantalla principal, avisos y paneles
  config/
    imageToPdf.ts          # constantes: 2000 px, JPEG 0.8, A4, margen 24 pt
  data/
    clients.json           # perfiles de cliente (fuente de verdad)
  types/
    client.ts              # Client, DocumentDefinition, configuración
    checklist.ts           # slots, marcas manuales y progreso
    workspace.ts           # WorkFile, nombres, inclusión y parejas
    cfdi.ts                # datos del CFDI
    pairing.ts             # tipos del emparejamiento
    satHelper.ts           # estado de la ayuda SAT
  stores/
    clients.ts             # carga y validación de la configuración
    session.ts             # cliente actual, checklist y progreso
    workspace.ts           # archivos, asignación, nombres y parejas
    cfdi.ts                # CFDI en memoria ligado al archivo
    email.ts               # Para, CC, asunto y ediciones manuales
    zip.ts                 # generación, estado y firma del ZIP
    pairing.ts             # orquesta emparejamiento con session/workspace
    autoAssign.ts          # orquesta auto-asignación XML/factura (Hito 13)
    notices.ts             # avisos globales y de configuración
    ui.ts                  # estado visual: panel abierto (sin persistencia)
  services/                # lógica pura, sin Vue ni Pinia
    validation.ts          # parseo y validación de clients.json
    clients.ts             # herencia de defaults y resolución de perfiles
    checklist.ts           # marcas manuales y cálculo de progreso
    workspace.ts           # operaciones puras sobre archivos
    naming.ts              # nombres, colisiones (sin distinguir mayúsculas)
    templates.ts           # {uuidSuffix}, {uuid}, RFC, asunto y ZIP
    cfdi.ts                # parseo XML/CFDI por namespace/localName
    emails.ts              # destinatarios y mailto:
    imageToPdf.ts          # tamaño, A4, márgenes y colocación
    imageToPdfBrowser.ts   # canvas, createImageBitmap y pdf-lib
    pairing.ts             # grupos, sufijos (2)/(3), truncado y avisos
    autoAssign.ts          # detección y planes de auto-asignación (Hito 13)
    satHelper.ts           # estado de la ayuda SAT por perfil
    zipPlan.ts             # entradas, total, avisos, bloqueos y colisiones
    zip.ts                 # fflate, procesamiento de uno en uno
    uiSummary.ts           # franja, chips, aviso crítico, insignias
    pwa.ts                 # mensajes e intervalos de actualización
    workLoss.ts            # aviso beforeunload
    globalErrors.ts        # normalización del error global
  composables/
    useClipboard.ts        # Clipboard API con respaldo
    useWorkGuard.ts        # beforeunload solo con archivos
    usePwaUpdate.ts        # registro del SW en modo prompt
    usePwaUpdateContext.ts # una sola instancia de PWA
    usePanelHistoryGuard.ts# botón Atrás de Android cierra el panel
  components/
    ClientSelect.vue       # selector de cliente del encabezado
    ProgressStrip.vue      # franja de progreso
    ToolChips.vue          # chips de herramientas
    WorkspacePanel.vue     # lista de archivos agrupada
    FilePicker.vue         # Agregar archivos / Tomar foto
    FileCard.vue           # tarjeta compacta y Más opciones
    RenameField.vue        # renombrado inline
    ImagePreview.vue       # vista ampliada
    SlotChecklist.vue      # panel Documentos
    SlotItem.vue           # un documento del checklist
    PairingPanel.vue       # panel Emparejar
    CfdiInfoPanel.vue      # panel Datos del XML
    SatHelper.vue          # ayuda SAT (perfiles con showSatHelper)
    EmailForm.vue          # panel Correo
    ZipSummary.vue         # panel Resumen del ZIP
    ZipActions.vue         # barra fija inferior
    BottomSheet.vue        # panel tipo hoja inferior
    AppMenu.vue            # menú
    EmptyState.vue         # estados vacíos
    CopyButton.vue         # botón Copiar reutilizable
    PwaUpdateNotice.vue    # aviso de actualización
    AppNotice.vue          # aviso informativo no bloqueante
    GlobalErrorNotice.vue  # aviso de error global
  assets/styles/
    main.css               # CSS propio con variables (claro/oscuro)
  test/fixtures/
    cfdi.ts                # XML ficticio para pruebas
public/                    # íconos PWA, maskable, favicon y apple-touch-icon
scripts/
  generate-icons.mjs       # regenera los íconos PNG
docs/
  PROGRESS.md              # estado verificado, decisiones y pendientes
  UI-MIGRACION.md          # inventario del refactor visual 12A/12B
```

## 14. Plan de trabajo incremental (el usuario prefiere avanzar paso a paso)

> **Fuente de verdad del avance:** `docs/PROGRESS.md`. Describe qué está implementado y verificado. Si algo en este documento contradice a `PROGRESS.md` sobre lo ya implementado, manda `PROGRESS.md`.

Trabaja por hitos pequeños y reporta al terminar cada uno (qué se hizo, cómo probarlo). No avances al siguiente hito sin que el actual compile y funcione.

**Todos los hitos están completados.** El estado real y la verificación viven en `docs/PROGRESS.md`; esta lista conserva el orden histórico.

1. **Hito 1 — Scaffolding:** Vite + Vue 3 + TS + Pinia + PWA, estructura de carpetas, `clients.json` con los 4 clientes, validación y tipos. — **Completado**.
2. **Hito 2 — Selección de cliente y checklist:** desplegable, render de slots (incluyendo `multiple`), marcado manual. — **Completado**.
3. **Hito 3 — Carga de archivos y asignación a slots**, miniaturas y vista de archivos. — **Completado**.
4. **Hito 4 — Renombrado mixto** (texto libre + sugerencias, conservar extensión, colisiones). — **Completado**.
5. **Hito 5 — Lectura de XML** (UUID, RFC emisor/receptor, `uuidSuffix`) con botones de copiar. — **Completado**.
6. **Hito 6 — Conversión imagen→PDF** (reducción, reemplazo, deshacer). — **Completado**.
7. **Hito 7 — Correo editable** (Para/CC/Asunto, múltiples destinatarios, copiar, `mailto:`). — **Completado**.
8. **Hito 8 — Generación de ZIP** (descargar + «Abrir Gmail con el correo listo»; el ZIP se adjunta a mano). — **Completado**.
9. **Hito 8.1 — Retiro de Compartir:** se eliminó el botón y `services/share.ts`; el flujo vigente es descargar y adjuntar manualmente. — **Completado**.
10. **Hito 9 — OSSA: emparejamiento OC↔remisión** con renombrado automático reactivo. — **Completado**.
11. **Hito 10 — Ayuda SAT para JRC** (enlace + datos copiables). — **Completado**.
12. **Hito 11 — Pulido PWA, pruebas en dispositivo, README, despliegue.** — **Completado**.
13. **Hito 12A — Pantalla principal compacta y paneles tipo hoja inferior.** — **Completado** (fusionado a `main` en `4516d6c`).
14. **Hito 12B — Tarjetas compactas y auditoría de repeticiones.** — **Completado** (fusionado a `main` en `4516d6c`).
15. **Hito 13 — Auto-asignación de XML y factura por UUID:** el XML libre se asigna al documento `isCfdiSource`; la factura PDF se asigna al documento `matchCfdiUuid` cuando su nombre original coincide con el UUID. Avisos no bloqueantes, opt-out manual e insignia **Auto**. — **Completado** (commit `6fb1454` en la rama `docs-pulido`, aún no fusionada a `main`).

> Los pendientes actuales no son de código: son verificaciones en el Galaxy A33 y
> en producción. Consúltalos en `docs/PROGRESS.md`, sección 11.

## 15. Criterios de aceptación

- Con el perfil **Pipas Ledesma**: subo factura, XML, OC y remisión (imagen); convierto la remisión a PDF; renombro con una sugerencia; la app me da el sufijo del UUID, el asunto `BARLET - ZZZZZZ`, y genero `ZZZZZZ.zip` con 4 archivos y **sin** la imagen original.
- Con **OSSA**: subo 8 OCs y 8 remisiones; empareja cada remisión con su OC y los nombres pasan a `Remision <nombre de la OC>`; si dejo 7 remisiones, solo hay aviso; si una OC tiene 2 remisiones no hay error.
- Con **JRC**: se muestra el acceso al portal del SAT y los datos RFC emisor/receptor/UUID copiables; puedo subir la consulta descargada y marcar todo el checklist.
- El ZIP se puede **descargar siempre**; después, **«Abrir Gmail con el correo listo»** abre Gmail con Para, CC y asunto, y el ZIP descargado se adjunta manualmente desde Descargas. No hay botón Compartir.
- Si cambia cualquier dato del paquete, el ZIP queda **desactualizado** y se pide regenerar; las **colisiones de nombres bloquean** la generación hasta resolverlas.
- **«Deshacer conversión»** sigue disponible después de generar el ZIP.
- Cambiar los correos/asunto en pantalla nunca se pierde por recálculos automáticos.
- Agregar un cliente nuevo = solo editar `clients.json`.
- La app es usable con una mano, en pantalla de ~360 px, sin scroll horizontal.
- Lighthouse PWA: instalable.

## 16. Fuera de alcance (por ahora)

- Backend, base de datos, cuentas de usuario, historial de envíos.
- Automatizar el portal del SAT (hay captcha; lo hace el usuario).
- Envío automático de correo vía Gmail API/OAuth (posible fase futura).
- App nativa.

## 17. Normas de trabajo para el agente

- Pregunta o deja `TODO` documentado ante ambigüedad; no inventes reglas de negocio.
- No agregues dependencias innecesarias; justifica cada una en el README o en el PR/commit.
- Commits pequeños y descriptivos (en español o inglés, consistentes).
- Escribe pruebas unitarias para la lógica pura: parseo CFDI (`cfdi.ts`), `uuidSuffix`, renombrado y colisiones, plantillas de asunto/ZIP, emparejamiento OC↔remisión (Vitest).
- **Las pruebas no dependen de valores del `clients.json` real** (correos, CC, asuntos). Usa configuraciones ficticias en línea o compara de forma dinámica con el perfil cargado.
- No agregues documentos reales (facturas, XML) ni correos reales a la documentación ni a las pruebas; usa fixtures ficticios. Los correos de contacto reales viven solo en `src/data/clients.json`.
- **Antes de cerrar cualquier tarea**: ejecutar `npm run test:run`, `npm run build` y `npm run lint`; todo debe pasar sin errores.
- **No reintroduzcas `navigator.share`** sin una prueba real en el dispositivo que demuestre que funciona con ZIP en Chrome Android.
- **En refactors visuales no toques `src/services` ni `src/stores`** (salvo estado visual, como `stores/ui.ts`, y funciones puras de presentación). Las pruebas existentes deben seguir intactas.
- Al terminar cada tarea, actualiza `docs/PROGRESS.md` con los hashes y la verificación reales, en un **commit separado de documentación**.
