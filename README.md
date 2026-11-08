# Empaquetador de entregas

PWA mobile-first para preparar el paquete de documentos de una entrega
(factura, XML, remisiones, órdenes de compra…), comprimirlo en un ZIP y
enviarlo por Gmail. **Todo se procesa en el navegador**: no hay backend ni se
suben documentos a ningún servidor.

## Estado

- [x] **Hito 1 — Scaffolding**: Vite + Vue 3 + TypeScript + Pinia + PWA,
      estructura de carpetas, `clients.json` con los 4 clientes, tipos y
      validación con mensajes en pantalla.
- [x] **Hito 2 — Selección de cliente y checklist**: desplegable de cliente,
      checklist manual por documento (con contador para los slots múltiples),
      avance y datos del correo en solo lectura. Sin persistencia.
- [x] **Hito 3 — Carga de archivos y asignación a slots**: selector de archivos
      y cámara, tarjetas con miniatura/vista previa, asignación manual al
      documento del checklist, avisos de duplicados, HEIC y tamaño total. Sin
      persistencia.
- [x] **Hito 4 — Renombrado mixto**: campo libre con la extensión fija,
      sugerencias del JSON, restauración del nombre original y avisos de
      colisiones con sufijo manual `(2)`, `(3)`… Sin persistencia.
- [x] **Hito 5 — Lectura de XML (CFDI)**: al asignar el XML a su documento se
      extraen UUID, sufijo, RFC emisor y receptor; se muestran con botones de
      copiar y se usan en la vista previa del asunto y del nombre del ZIP. Sin
      persistencia.
- [x] **Hito 6 — Conversión imagen → PDF**: cada tarjeta JPEG/PNG se puede
      convertir a PDF, con reducción de tamaño, reemplazo del original y opción
      de deshacer. Sin persistencia.
- [x] **Hito 7 — Correo editable**: Para y CC como chips, asunto automático o
      manual que no se sobrescribe, botones de copiar y `mailto:` de respaldo
      sin adjunto. Sin persistencia.
- [x] **Hito 8 — Generación y descarga de ZIP**: resumen previo, inclusión por
      archivo, generación con `fflate` y descarga. El envío se completa abriendo
      Gmail con el correo listo y adjuntando el ZIP descargado. Sin persistencia.
      *(Hito 8.1 retiró el botón Compartir: Chrome en Android no comparte archivos
      ZIP con la Web Share API.)*
- [x] **Hito 9 — Emparejamiento OC ↔ remisión**: genérico y dirigido por el
      JSON; cada remisión se empareja con su orden de compra, se renombra sola
      como `Remision {nombre de la OC}` y el ZIP usa ese nombre. Conteos
      distintos y remisiones sin pareja solo advierten. Sin persistencia.
- [x] **Hito 10 — Ayuda SAT para JRC**: visible solo en perfiles con
      `showSatHelper`; abre el portal del SAT en otra pestaña, muestra folio
      fiscal y RFC copiables del XML y guía para subir el PDF de la consulta.
      Sin automatizar el captcha ni prellenar el portal. Sin persistencia.
- [ ] Hito 11 — Pulido PWA, pruebas en dispositivo y despliegue

## Requisitos

- Node.js 20.19+ (probado con Node 24).
- npm 10+.

## Comandos

```bash
npm install       # instalar dependencias
npm run dev       # servidor de desarrollo (http://localhost:5173)
npm run build     # type-check + build de producción en dist/
npm run preview   # servir el build localmente
npm run test      # pruebas unitarias (Vitest, modo watch)
npm run test:run  # pruebas unitarias una sola vez
npm run lint      # ESLint
npm run icons     # regenerar los íconos PNG de public/
```

## Estructura

```
src/
  main.ts              # arranque de Vue + Pinia
  App.vue              # shell: cliente, checklist y correo
  data/clients.json    # perfiles de cliente (fuente de verdad)
  types/
    client.ts          # tipos de la configuración
    checklist.ts       # estado y avance del checklist
    workspace.ts       # archivos cargados y su asignación
    cfdi.ts            # datos extraídos del XML
    pairing.ts         # contexto de emparejamiento para la UI
  services/
    validation.ts      # validación y normalización del JSON
    clients.ts         # carga + herencia de defaults
    checklist.ts       # lógica pura del checklist
    workspace.ts       # duplicados, tamaños, tipos y object URLs
    naming.ts          # nombres finales, sanitización y sufijos
    cfdi.ts            # parseo de CFDI (UUID y RFC)
    templates.ts       # asunto y nombre del ZIP con variables
    emails.ts          # validación, parseo de destinatarios y mailto
    zipPlan.ts         # resumen previo del ZIP (puro)
    zip.ts             # generación del ZIP con fflate
    pairing.ts         # grupos, nombres automáticos y avisos (puro)
    satHelper.ts       # visibilidad, URL y datos copiables del SAT (puro)
  stores/
    clients.ts         # configuración de clientes
    session.ts         # cliente actual + checklist (sin persistencia)
    workspace.ts       # archivos de la sesión (sin persistencia)
    cfdi.ts            # datos del XML asignado (sin persistencia)
    email.ts           # Para, CC y asunto editables (sin persistencia)
    zip.ts             # estado del ZIP generado (sin persistencia)
    pairing.ts         # emparejamiento entre documentos (sin persistencia)
  composables/
    useClipboard.ts    # copiar con respaldo para contextos no seguros
  components/
    ClientSelect.vue   # desplegable de cliente
    WorkspacePanel.vue # alta de archivos y agrupación por asignación
    FilePicker.vue     # botones «Agregar archivos» y «Tomar foto»
    FileCard.vue       # miniatura, datos, renombrado, asignación y quitar
    RenameField.vue    # campo de nombre, extensión fija y sugerencias
    ImagePreview.vue   # vista ampliada de una imagen
    CfdiInfoPanel.vue  # UUID, sufijo y RFC con botones de copiar
    CopyButton.vue     # botón reutilizable con confirmación «Copiado»
    SlotChecklist.vue  # avance + lista de documentos
    SlotItem.vue       # un documento (archivos y marca manual)
    EmailForm.vue      # Para / CC / asunto editables y mailto de respaldo
    PairingPanel.vue   # grupos OC ↔ remisión, conteos y emparejar por orden
    SatHelper.vue      # enlace al portal del SAT y datos copiables
    ZipSummary.vue     # resumen previo del ZIP y colisiones
    ZipActions.vue     # generar, descargar y abrir Gmail
  assets/styles/       # CSS global con variables (claro/oscuro)
public/                # íconos PWA y favicon
scripts/               # generador de íconos (sin dependencias)
```

## Uso (Hitos 3 a 10)

1. Elige un cliente en el desplegable. Se cargan sus documentos y sus datos
   de correo.
2. Usa **Agregar archivos** para elegir PDF, XML o imágenes, o **Tomar foto**
   para abrir la cámara. Puedes agregar archivos varias veces.
3. Cada archivo aparece como tarjeta con su nombre final, tipo y tamaño.
   En las imágenes, toca la miniatura para verla ampliada; los PDF, XML y otros
   archivos se abren en otra pestaña.
4. Toca **Renombrar** para editar solo la base del nombre; la extensión queda
   fija. Puedes escribir libremente o tocar una sugerencia (`FIRMA REM`,
   `FIRMA FAC`, `FIRMA OC`, `REMISION`) y luego **Aceptar**. **Restaurar nombre
   original** vuelve al nombre con el que llegó el archivo.
5. En **¿Qué documento es?** asigna el archivo al documento que corresponda.
   Los que aún no clasificas quedan en **Sin asignar**.
6. Si el perfil usa emparejamiento (OSSA), el panel **Emparejamiento de
   documentos** agrupa las remisiones con su orden de compra. Elige la OC en
   **Emparejar con** dentro de cada remisión, o usa **Emparejar por orden de
   carga** para completar las parejas libres. La remisión toma el nombre
   `Remision {nombre de la OC}` y lo actualiza si renombras la OC. Si los
   conteos no coinciden, solo se muestra un aviso.
7. Asigna el **XML de la factura** a su documento. La app muestra el **sufijo
   del UUID** en grande, el UUID completo, el RFC emisor y el RFC receptor, cada
   uno con su botón **Copiar**. El asunto y el nombre del ZIP se previsualizan
   con esos datos; sin XML se muestran las plantillas literales y el ZIP indica
   «Se calculará al cargar el XML».
8. Si el perfil activa `showSatHelper` (JRC), aparece **Ayuda para la consulta
   del SAT** junto a los datos del XML. Copia el folio fiscal y los RFC, abre
   el portal del SAT en otra pestaña, resuelve el captcha y guarda el resultado
   como PDF. Vuelve a la app y asígnalo a **Consulta de verificación de
   comprobantes fiscales (SAT)**. La app no automatiza el portal ni el captcha.
9. El checklist combina archivos y marcas manuales: un documento está listo si
   tiene al menos un archivo asignado o si lo marcaste a mano. Los avisos
   (slot simple con varios archivos, documentos faltantes, nombres repetidos,
   total mayor a 25 MB) **nunca bloquean**. Si dos nombres finales coinciden,
   cada tarjeta ofrece **Agregar sufijo (2)** para el siguiente número libre.
10. En **Correo**, revisa o edita **Para**, **CC** y **Asunto**. Puedes escribir
   varios correos separados por coma, espacio o punto y coma, pegarlos juntos o
   quitarlos con la × de cada chip. Los inválidos se quedan en el campo para
   corregirlos. El asunto se completa con el XML; si lo cambias a mano, ya no se
   sobrescribe. Usa **Copiar** para llevarte los datos a Gmail o **Abrir Gmail
   con el correo listo**.
11. Revisa el **resumen del ZIP**: nombres finales, tamaño total y advertencias.
    Puedes desmarcar **Incluir en el ZIP** en cualquier archivo. Si hay nombres
    repetidos, aplica el sufijo `(2)`, `(3)`… desde el mismo resumen. Toca
    **Generar ZIP** y luego **Descargar ZIP**.
12. Abre Gmail con **Abrir Gmail con el correo listo** y adjunta el ZIP
    descargado con el clip (Adjuntar archivo) desde Descargas.
13. Si cambias de cliente con archivos o marcas, la app pide confirmación y
    reinicia el checklist, el área de trabajo, los datos del XML, el
    emparejamiento y el correo editado.

> Nada se guarda en el teléfono: al recargar la app se empieza de cero. Los
> archivos no se suben a ningún servidor.

## Configurar clientes (`src/data/clients.json`)

El JSON se valida al arrancar. Si algo está mal, la app lo indica en pantalla
con la ruta exacta del problema. Los cambios requieren recargar la app.

### `defaults`

Valores que heredan todos los clientes que no los definan:

| Campo              | Descripción                                                        |
| ------------------ | ------------------------------------------------------------------ |
| `cc`               | Arreglo de correos en copia oculta (obligatorio, no puede ir vacío) |
| `subjectTemplate`  | Plantilla del asunto; por defecto `BARLET - {uuidSuffix}`           |
| `body`             | Cuerpo del correo (vacío = solo el ZIP adjunto)                    |
| `zipNameTemplate`  | Nombre del ZIP sin `.zip`; por defecto `{uuidSuffix}`               |

Variables disponibles: `{uuidSuffix}`, `{uuid}`, `{rfcEmisor}`,
`{rfcReceptor}` y `{clientName}`. En `autoRenameTemplate` también existe
`{pairedBaseName}`.

- `renameSuggestions`: textos sugeridos al renombrar archivos.
- `satVerifyUrl`: portal del SAT que abre la ayuda. Se usa solo en perfiles con
  `showSatHelper: true`; debe ser una URL https.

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
    { "key": "factura", "label": "Factura", "kind": "pdf", "required": true, "multiple": false },
    { "key": "xml", "label": "XML de la factura", "kind": "xml", "required": true, "multiple": false, "isCfdiSource": true }
  ]
}
```

Reglas:

- `id`: minúsculas, números y guiones; no se puede repetir.
- `to` y `cc`: arreglos de correos. Si omitas `cc`, se usa `defaults.cc`.
  Puedes dejar `to` vacío (`[]`) y escribirlo en pantalla.
- `documents[].key`: único dentro del cliente; identifica al slot.
- `multiple: true`: el slot admite varios archivos.
- `required`: solo afecta avisos del checklist; nunca bloquea el ZIP.
- `isCfdiSource: true`: ese XML alimenta el UUID y los RFC del correo.
- `showSatHelper: true`: muestra la ayuda del SAT (enlace al portal y datos
  copiables). Requiere un documento de verificación en el checklist.
- `pairsWith`: clave del documento con el que se empareja (p. ej. `"oc"`).
  Requiere `autoRenameTemplate`, por ejemplo `"Remision {pairedBaseName}"`.

> Los correos de **OSSA**, **Dicom** y **JRC** vienen vacíos (`[]`) a
> propósito: agrégalos en `src/data/clients.json` cuando los tengas. Pipas
> Ledesma ya incluye sus destinatarios de ejemplo.

## Despliegue

Es una app estática: publica la carpeta `dist/` en Netlify, Cloudflare Pages o
GitHub Pages (siempre con HTTPS para que funcione el service worker y la PWA
instalable).

- **Netlify / dominio propio**: `npm run build` y publica `dist/`.
- **GitHub Pages bajo subruta** (por ejemplo `/packerium/`):

  ```bash
  VITE_BASE_PATH=/packerium/ npm run build
  ```

  El valor se aplica a `base` de Vite y al manifest de la PWA.

## Privacidad

Los documentos fiscales nunca salen del dispositivo. Las pruebas usan
fixtures ficticios; no se deben agregar facturas, XML ni correos reales al
repositorio.

## Decisiones de la fase 1

- **CSS propio con variables** (sin framework de UI) para mantener el paquete
  pequeño y el diseño mobile-first.
- **Validación propia** en TypeScript en lugar de una librería de esquemas:
  menos dependencias y mensajes en español ajustados al proyecto.
- **Íconos generados con un script** (`scripts/generate-icons.mjs`) usando solo
  `node:zlib`, para no añadir dependencias de imágenes.
- Los archivos PNG de los íconos se versionan en `public/`; se regeneran con
  `npm run icons`.

## Decisiones del Hito 2

- **Estado del checklist en memoria** (Pinia), sin `localStorage`. Cada
  elemento marcado es un `SlotEntry` con `fileId: null`; en el Hito 3 se
  reemplazará por el archivo real sin cambiar la estructura del checklist.
- **Un slot múltiple está "listo" desde su primer elemento.** La barra de
  avance cuenta documentos del perfil, no archivos.
- **El renglón completo del checkbox es el área táctil** (mínimo 56 px de
  alto), pensado para usarse con una mano a 360 px de ancho.
- **La lista solo advierte**: marcar o dejar documentos pendientes nunca
  bloquea la app.
- **`no-undef` desactivado en archivos TypeScript/Vue**: TypeScript y
  `vue-tsc` ya validan los globales del DOM (`window`, `Event`, etc.) y ESLint
  generaba falsos positivos.

## Decisiones del Hito 3

- **La asignación vive en `WorkFile.slotKey`** (store `workspace`), no en
  `SlotEntry.fileId`. Así hay una sola fuente de verdad y el checklist
  conserva sus marcas manuales. `SlotEntry.fileId` queda reservado y en `null`.
- **Un documento está listo con archivos asignados o con una marca manual.**
  El avance (`calculateProgress`) recibe los conteos por slot y suma ambos.
- **Las marcas manuales siguen existiendo** para documentos que no se cargan a
  la app. En slots simples, el checkbox ahora significa «marcar como listo sin
  archivo»; no desasigna ni borra archivos.
- **Slots múltiples**: el contador muestra primero los **archivos asignados** y
  además las marcas manuales. Los botones **− / +** solo ajustan las marcas
  manuales (nunca borran archivos); el botón − se deshabilita en cero. Así el
  contador refleja los archivos sin volver destructivo el control.
- **Un slot simple con varios archivos solo advierte**; no se impide asignar
  ni se bloquea el resto del flujo.
- **Duplicados**: se considera duplicado el mismo nombre + tamaño + fecha de
  modificación. Se omite y se avisa con la lista de nombres; no se agrega en
  silencio.
- **Object URLs**: uno por archivo, con `loading="lazy"` y `decoding="async"`.
  Se liberan al quitar el archivo, al reiniciar el área de trabajo y al cambiar
  de cliente. No se usa base64.
- **HEIC/HEIF**: se detectan por extensión o MIME. No se intenta renderizarlos;
  se muestra un ícono genérico y un aviso claro, sin romper la app.
- **Límite de Gmail**: si el total supera 25 MB se muestra un aviso suave. No
  bloquea ninguna acción.
- **Quitar un archivo pide confirmación** (es irreversible en la sesión).
- **Fuera de este hito**: renombrar, leer XML, convertir a PDF, correo editable,
  ZIP y emparejamiento OC ↔ remisión. `originalName` se conserva intacto para
  que el Hito 4 lo use como base.

## Decisiones del Hito 4

- **Nombre derivado**: `WorkFile` guarda `baseName`, `nameExtension` y
  `nameOrigin`; el nombre final siempre se calcula con `finalNameOf` en
  `src/services/naming.ts`. No se guarda un `finalName` que pueda quedar
  desactualizado.
- **La extensión es fija** y conserva su texto original (por ejemplo, `.JPG`).
  El Hito 6 solo tendrá que cambiar `nameExtension` a `.pdf`.
- **Solo se edita la base**: el usuario escribe libremente o elige una
  sugerencia de `renameSuggestions`. La extensión se muestra al lado y no es
  editable.
- **Restaurar nombre original** recupera la base del `originalName` y conserva
  la extensión actual; así no deshace por accidente una futura conversión a
  PDF. `originalName` nunca se modifica.
- **Validación permisiva pero explícita**: se rechazan nombres vacíos,
  caracteres inválidos, caracteres de control, punto final y bases de más de
  120 caracteres, con mensajes en español.
- **Colisiones solo advierten**: se comparan todos los nombres finales sin
  distinguir mayúsculas. La app no renombra sola; el usuario decide con
  **Agregar sufijo (2)**, que busca el siguiente número libre (`(2)`, `(3)`…).
- **Sin persistencia**: al cambiar de cliente se reinician archivos, nombres y
  checklist.
- No se agregaron dependencias.

## Decisiones del Hito 5

- **Parseo puro con `DOMParser`**: `src/services/cfdi.ts` no depende de Vue ni
  de Pinia, nunca lanza excepciones y resuelve los nodos por
  namespace/`localName`, no por el prefijo textual. Funciona igual con CFDI 3.3
  y 4.0 y con prefijos distintos (`cfdi:`, `x:`…).
- **El UUID es el dato imprescindible**: sin Comprobante, sin timbre o con UUID
  vacío se devuelve un error en español. Si solo falta un RFC, se devuelve
  `ok: true` con el campo en `null` y una advertencia, para no bloquear el resto
  del flujo.
- **`uuidSuffix`** es lo que sigue al último guion del UUID. Si no hay guion (o
  el último segmento está vacío), se usa el UUID completo y se advierte.
- **Estado ligado al `WorkFile`**: el store `cfdi` guarda una entrada por id de
  archivo y solo lee el XML asignado a un documento con `isCfdiSource: true`.
  Al desasignar, quitar o reemplazar el archivo se limpia; renombrarlo no
  vuelve a leerlo porque los datos dependen del contenido.
- **Varios XML en el mismo documento**: se usa el **primero asignado**
  (`WorkFile.assignmentOrder`) y se muestra un aviso. Nunca se bloquea.
- **Plantillas visibles**: `renderTemplate` deja las variables sin valor tal
  cual (`{rfcEmisor}`) para que el usuario note el dato faltante; nunca escribe
  `undefined`. El nombre del ZIP se sanea con las reglas de `naming.ts` y usa
  `paquete.zip` como respaldo.
- **Copiado con respaldo**: `useClipboard` usa `navigator.clipboard` y, si no
  está disponible o falla (contexto no seguro), un `textarea` temporal con
  `document.execCommand('copy')`. La confirmación «Copiado» se limpia sola.
- **Nueva devDependency `happy-dom`**: Vitest corre en entorno `node` y no
  incluye `DOMParser`. Se usa **solo en las pruebas** de CFDI, del store y del
  portapapeles; la app no la importa ni la incluye en el build.

## Decisiones del Hito 8

- **Generación y descarga**: el resumen es puro (`services/zipPlan.ts`), el ZIP
  se arma con `fflate` cargado con `import()` dinámico y la descarga usa
  `<a download>` + `URL.createObjectURL`. La imagen convertida a PDF no entra al
  ZIP.
- **Sin botón Compartir**: el Hito 8 lo incluyó con la Web Share API, pero en el
  Galaxy A33 (Chrome en Android) no compartía archivos ZIP. El Hito 8.1 lo
  retiró por completo. El flujo vigente es **Generar ZIP → Descargar ZIP →
  Abrir Gmail con el correo listo → adjuntar el ZIP manualmente**.
- **Estado del ZIP**: `idle | generating | ready | stale | error` con una firma
  del contenido; cualquier cambio deja el ZIP desactualizado y hay que
  regenerarlo. Sin persistencia.

## Decisiones del Hito 9

- **Emparejamiento genérico**: el JSON decide qué documento se empareja con
  cuál (`pairsWith`) y cómo se nombra (`autoRenameTemplate` con
  `{pairedBaseName}`). El código no conoce a OSSA; un perfil sin esos campos se
  comporta igual que antes.
- **Nombre derivado**: `finalNameOf(file, autoBaseName?)` es la única forma de
  calcular el nombre final. El archivo solo guarda `pairedWithFileId` y
  `pairingOrder`; la base original nunca se sobrescribe, así que desemparejar
  devuelve el nombre propio. Renombrar a mano conserva la pareja pero deja de
  seguir a la OC, y **Usar nombre automático** lo reactiva.
- **Permisivo**: N órdenes y M remisiones con conteos distintos, una OC con
  varias remisiones (`(2)`, `(3)`…) o remisiones sin pareja solo generan
  avisos. Las colisiones de nombres siguen bloqueando el ZIP.
- **ZIP al día**: el emparejamiento y los nombres automáticos entran en la
  firma del ZIP, de modo que cualquier cambio lo deja `stale`.
