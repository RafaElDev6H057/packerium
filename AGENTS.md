# AGENTS.md — Empaquetador de entregas (PWA mobile-first, Vue 3, sin backend)

> **Estado del proyecto:** los hitos 1 a 11 y el **refactor visual 12A + 12B** (pantalla principal compacta, paneles tipo hoja inferior y tarjetas de archivo compactas) están completos. **`docs/PROGRESS.md` es la fuente de verdad** sobre lo implementado y verificado; si este documento contradice `PROGRESS.md`, manda `PROGRESS.md`. Las secciones de plan (hitos, criterios de aceptación y fuera de alcance) se conservan como contexto histórico.
>
> Documento de contexto e instrucciones para un agente de IA (OpenCode). Léelo COMPLETO antes de escribir código. Nada de lo descrito aquí es opcional salvo que se indique. Si algo es ambiguo, NO inventes: deja un `TODO` documentado y continúa con la opción más simple y reversible.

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
- **Stack:** Vue 3 (Composition API, `<script setup>`), Vite, TypeScript (preferido), Pinia para estado, Vue Router solo si hace falta, `vite-plugin-pwa` para PWA. CSS: elegir UNA opción simple (CSS moderno con variables o Tailwind) y mantenerla consistente. Sin frameworks de UI pesados.
- **Mobile-first estricto:** se diseña primero para ~360–412 px de ancho; escritorio es secundario (solo que no se rompa).
- **Los perfiles de cliente viven en un JSON dentro del proyecto** (`src/data/clients.json`), NO en `localStorage` como fuente de verdad (Safari/otros navegadores pueden purgar almacenamiento; además el usuario edita el JSON). Ver sección 6.
- **Nada se persiste obligatoriamente.** Si se guarda algo (p. ej. última edición de correos), debe ser opcional y no crítico. Prioridad actual: cero persistencia.
- **Idioma de la interfaz: español (México).** Código y comentarios: nombres técnicos en inglés está bien; textos visibles al usuario en español.
- Código limpio, mantenible, con convenciones explícitas, componentes pequeños, lógica separada de la UI (composables/servicios). El usuario valora arquitectura clara y archivos bien organizados.

## 3. Librerías sugeridas (verificar versiones vigentes al instalar)

| Necesidad | Librería sugerida | Notas |
|---|---|---|
| ZIP en navegador | `fflate` | Los PDF/JPEG/PNG ya vienen comprimidos: usar **nivel 0 (store)** para ellos. |
| Imagen → PDF | `pdf-lib` (o `jsPDF`) | Una imagen por página; página ajustada al tamaño de la imagen o A4 con la imagen escalada y centrada (decidir y documentar). |
| Parseo XML | `DOMParser` nativo | Sin librerías extra. |
| PWA | `vite-plugin-pwa` | Manifest + service worker; instalable en Android. |
| Vista previa PDF | Abrir con `URL.createObjectURL` en nueva pestaña/visor del sistema (opción simple); `pdfjs-dist` solo si se justifica. | Evitar dependencias pesadas si no hacen falta. |
| Reducción de imágenes | Canvas nativo (`createImageBitmap` + `canvas.toBlob`) | Para controlar peso antes de convertir a PDF. |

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

Dentro de los paneles se conservan todas las funciones ya descritas en las secciones siguientes:

- **Documentos** (manual): cada documento del perfil es un **espacio (slot)**; el usuario **asigna manualmente** cada archivo (la app no adivina qué es). Los slots pueden quedar vacíos: el checklist muestra qué falta, pero **no bloquea**.
- **Por archivo:** la tarjeta compacta muestra miniatura o ícono, nombre final, tamaño y selector de documento; **Renombrar** (sección 7) y **Convertir/Deshacer PDF** (sección 11) están siempre visibles. **Más opciones** agrupa incluir en el ZIP, abrir, restaurar nombre, usar nombre automático, sufijo y quitar con confirmación.
- **Datos del XML** o **XML y SAT** (secciones 8 y 10): datos extraídos con botones de copiar.
- **Correo** (sección 9): destinatarios, CC y asunto precargados, **siempre editables**.
- **Resumen del ZIP** (sección 10): única ubicación de las advertencias completas, archivos incluidos, bloqueos y botones de sufijo; **Generar/Descargar** y **Abrir Gmail** viven en la barra fija.
- **Emparejar** (sección 5.2): solo para perfiles con `pairsWith`.

Los paneles miden como máximo **92 dvh**, tienen scroll interno, título y **Cerrar** (≥44 px), scrim, foco, `Escape`, cierre con el gesto/tecla Atrás de Android y bloqueo del scroll de fondo. Solo hay un panel abierto a la vez y el borrador del correo se conserva al cambiar de panel; al cambiar de cliente los paneles se cierran y el estado visual se reinicia con «Empezar de nuevo».

**Regla de repeticiones:** cada dato tiene una sola ubicación principal. Las advertencias completas viven solo en **Resumen del ZIP**; los nombres finales, en la tarjeta y el resumen; el UUID/RFC, solo en **Datos del XML**; el estado del ZIP, solo en la barra fija; el progreso, en la franja y **Documentos**; el correo, en su panel. Los paneles no repiten su `<h2>` porque el encabezado de la hoja ya lo muestra. La única excepción intencional es el panel **Emparejar**, que conserva nombres y avisos porque los necesita para emparejar.

## 5. Clientes (datos a cargar en el JSON)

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
- Correos "Para": los agrega el usuario en el JSON (dejar arreglo vacío o con placeholder). CC por defecto igual que los demás.
- Asunto: `BARLET - {uuidSuffix}`
- **Regla especial de emparejamiento OC ↔ Remisión (crítica):**
  - Un pedido puede traer N órdenes de compra (p. ej. 8, o 5…) y normalmente N remisiones.
  - Normalmente el número de OCs = número de remisiones, **pero NO es obligatorio** (una OC puede tener 2 remisiones; el sistema es permisivo). Si el conteo no coincide, mostrar **aviso informativo, nunca bloqueo**.
  - Cada remisión se **empareja manualmente** con una OC mediante un desplegable (en la tarjeta de la remisión, elegir "OC a la que pertenece"). Varias remisiones pueden apuntar a la misma OC.
  - Al emparejar, la remisión se **renombra automáticamente** a: `Remision {nombre-base-de-la-OC}` + extensión de la remisión (la final, p. ej. `.pdf` si se convirtió). Ejemplo: OC llamada `OC-123.pdf` → remisión `Remision OC-123.pdf`.
  - Si dos remisiones apuntan a la misma OC, evitar colisión de nombres añadiendo sufijo incremental legible (`Remision OC-123 (2).pdf`).
  - Si luego se renombra la OC, las remisiones emparejadas deben **actualizar su nombre** automáticamente (nombre derivado/reactivo), salvo que el usuario haya editado manualmente ese nombre (en ese caso respetar el manual y marcar el cambio).
  - El usuario necesita **ver los archivos dentro de la app** (miniatura/visor) para identificar qué OC corresponde a qué remisión.

### 5.3 Dicom (`dicom`)
- Documentos: Factura, XML, Orden de compra, Remisión (4).
- Correos "Para": los agrega el usuario. CC igual que los demás.
- Asunto: igual que los demás (`BARLET - {uuidSuffix}`).

### 5.4 JRC (`jrc`)
- Documentos: Factura, XML, Orden de compra, Constancia de recepción, Cotización, **Remisión (puede haber varias)**, **Consulta de verificación de comprobantes fiscales (SAT)**.
- Correos "Para": los agrega el usuario. CC igual que los demás.
- Asunto: igual que los demás.
- **Constancia SAT / Consulta de verificación:** el usuario la obtiene manualmente en el portal del SAT (hay captcha; **NO se automatiza**). La app solo ayuda:
  - Botón/entrada rápida que abre `https://verificacfdi.facturaelectronica.sat.gob.mx/` en una pestaña nueva (`target="_blank"`, `rel="noopener noreferrer"`).
  - Muestra, con botón de copiar individual, **RFC Emisor, RFC Receptor y folio (UUID completo)**, extraídos del XML cargado (sección 8). El usuario los pega en el portal.
  - Después, el usuario sube el archivo resultante (descargado del SAT) y lo asigna al slot correspondiente.
  - Esta ayuda del SAT se muestra **solo en perfiles que la requieran** (flag en el JSON, ver sección 6); el flag puede activarse para otros clientes en el futuro.

> El sistema debe quedar preparado para **cualquier cliente nuevo** solo editando el JSON, sin tocar código.

## 6. Esquema del JSON de clientes (`src/data/clients.json`)

El agente debe definir tipos TypeScript equivalentes y **validar el JSON al cargar** (mensaje claro en pantalla si está mal formado). Esquema propuesto:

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
        { "key": "factura", "label": "Factura", "kind": "pdf", "required": true, "multiple": false },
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
        { "key": "factura", "label": "Factura", "required": true, "multiple": false },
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
        { "key": "factura", "label": "Factura", "required": true, "multiple": false },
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
        { "key": "factura", "label": "Factura", "required": true, "multiple": false },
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
- `pairsWith` + `autoRenameTemplate` habilitan el emparejamiento (OSSA). Debe ser genérico: cualquier cliente futuro puede usarlo.
- Los correos de Dicom, JRC y OSSA quedan vacíos (`[]`) con comentario/README explicando dónde agregarlos (el usuario los llenará).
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

- **No hay límite de archivos**: se empaqueta todo lo que esté en el área de trabajo asignado a slots (y decidir/explicar qué pasa con archivos sin asignar: por defecto, **incluirlos** si el usuario no los quitó, con indicador visible; o excluirlos con una opción clara — documentar la decisión).
- Si un archivo imagen se **convirtió a PDF**, en el ZIP va **solo el PDF**; la imagen original **no debe aparecer** en el ZIP (sin rastro).
- Nombre del ZIP: `{uuidSuffix}.zip`.
- Usar `fflate`; nivel 0 (store) para PDF/JPEG/PNG; no bloquear la UI (procesar de forma asíncrona, mostrar progreso, procesar archivos de uno en uno para cuidar memoria en el A33).
- Mostrar un **resumen previo**: lista final de archivos con nombres definitivos, tamaño total y advertencias (faltantes del checklist, emparejamientos incompletos, tamaño > ~25 MB límite de adjuntos de Gmail). Las colisiones de nombres **bloquean** la generación; el resto solo advierte.
- El **ZIP se invalida automáticamente** (`stale`) cuando cambia cualquier cosa que afecte al paquete: archivos, nombres finales, inclusiones, emparejamientos, nombre del ZIP o cliente. Hay que regenerarlo.
- **«Deshacer conversión» sigue disponible después de generar** el ZIP; al usarlo, el ZIP queda desactualizado en lugar de bloquear la acción.
- **Dos salidas, siempre visibles y claras:**
  1. **Descargar ZIP** (obligatorio, siempre disponible; el usuario debe poder guardar el ZIP en el teléfono). Descarga con `<a download>` + `URL.createObjectURL` y liberar la URL después (`revokeObjectURL`).
  2. **Abrir Gmail con el correo listo**: `mailto:` con Para, CC y asunto ya codificados; el usuario adjunta el ZIP descargado manualmente con el clip desde Descargas. No se usa la Web Share API (Chrome en Android no comparte archivos ZIP de forma fiable).
- Tipo MIME del ZIP: `application/zip`.

## 11. Conversión imagen → PDF

- Solo para archivos de imagen (JPEG/PNG). HEIC/HEIF se detecta y se conserva, pero **no se previsualiza ni se convierte**: se avisa con un mensaje claro en lugar de fallar. No se agregan decodificadores HEIC.
- Es **opcional, por archivo** (interruptor). El usuario decide.
- Antes de crear el PDF, **reducir** imágenes grandes (p. ej. lado largo máx. ~2000 px, calidad JPEG ~0.8; parametrizable en una constante) para controlar el peso (fotos de cámara pesan mucho).
- Resultado: un PDF de una página por imagen. El nombre conserva la base del nombre (o el nombre editado) con extensión `.pdf`.
- Al convertir, **reemplazar** el archivo original en el área de trabajo por el PDF (la imagen ya no existe para el ZIP).
- Permitir **deshacer la conversión siempre** (volver a la imagen original), incluso después de generar el ZIP. Si ya se generó, el ZIP queda **desactualizado** y pide regenerarse; no se bloquea la acción.

## 12. PWA y móvil

- Manifest completo (nombre, íconos, `display: standalone`, `lang: es-MX`, colores), instalable en Android desde Chrome.
- Service worker para cachear la app (funciona abierta sin conexión; el envío del correo sí requiere conexión).
- Hospedaje estático con HTTPS (GitHub Pages o Netlify). Documentar los pasos de despliegue en el README. **Importante:** si es GitHub Pages bajo subruta, configurar `base` en Vite correctamente.
- Optimizaciones: no cargar librerías pesadas hasta que se usen (import dinámico para `pdf-lib`, `fflate`).
- Accesibilidad básica: etiquetas, contraste suficiente, objetivos táctiles grandes, soporte de modo claro/oscuro opcional.

## 13. Estructura de proyecto sugerida

```
src/
  main.ts
  App.vue
  data/clients.json
  types/            # tipos TS: Client, DocumentSlot, WorkFile, CfdiInfo...
  stores/           # Pinia: workspace (archivos, asignaciones), session (cliente actual)
  services/         # cfdi.ts (parse XML), zip.ts, zipPlan.ts, pairing.ts, pdf.ts (imagen->PDF), naming.ts, validation.ts
  composables/      # useClipboard, useFilePicker...
  components/       # ClientSelect, FileCard, SlotChecklist, RenameField, PairingSelect, CfdiInfoPanel, EmailForm, ZipActions, SatHelper
  assets/
public/             # íconos PWA
README.md           # en español: uso, cómo editar clients.json, despliegue
```

## 14. Plan de trabajo incremental (el usuario prefiere avanzar paso a paso)

> **Fuente de verdad del avance:** `docs/PROGRESS.md`. Describe qué está implementado y verificado. Si algo en este documento contradice a `PROGRESS.md` sobre lo ya implementado, manda `PROGRESS.md`.

Trabaja por hitos pequeños y reporta al terminar cada uno (qué se hizo, cómo probarlo). No avances al siguiente hito sin que el actual compile y funcione.

1. **Hito 1 — Scaffolding:** Vite + Vue 3 + TS + Pinia + PWA, estructura de carpetas, `clients.json` con los 4 clientes, validación y tipos.
2. **Hito 2 — Selección de cliente y checklist:** desplegable, render de slots (incluyendo `multiple`), marcado manual.
3. **Hito 3 — Carga de archivos y asignación a slots**, miniaturas y vista de archivos.
4. **Hito 4 — Renombrado mixto** (texto libre + sugerencias, conservar extensión, colisiones).
5. **Hito 5 — Lectura de XML** (UUID, RFC emisor/receptor, `uuidSuffix`) con botones de copiar.
6. **Hito 6 — Conversión imagen→PDF** (reducción, reemplazo, deshacer).
7. **Hito 7 — Correo editable** (Para/CC/Asunto, múltiples destinatarios, copiar, `mailto:`).
8. **Hito 8 — Generación de ZIP** (descargar + «Abrir Gmail con el correo listo»; el ZIP se adjunta a mano).
9. **Hito 9 — OSSA: emparejamiento OC↔remisión** con renombrado automático reactivo.
10. **Hito 10 — Ayuda SAT para JRC** (enlace + datos copiables).
11. **Hito 11 — Pulido PWA, pruebas en dispositivo, README, despliegue.**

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
- Nunca registres ni subas documentos reales (facturas, XML) ni correos reales de clientes a ningún lugar; usa fixtures ficticios en pruebas.
- Antes de dar por terminado un hito: `npm run build` sin errores y lint limpio.
