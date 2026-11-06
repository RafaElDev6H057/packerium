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
- [ ] Hito 3 — Carga de archivos y asignación a slots
- [ ] Hito 4 — Renombrado mixto
- [ ] Hito 5 — Lectura de XML (CFDI)
- [ ] Hito 6 — Conversión imagen → PDF
- [ ] Hito 7 — Correo editable
- [ ] Hito 8 — Generación de ZIP y compartir
- [ ] Hito 9 — OSSA: emparejamiento OC ↔ remisión
- [ ] Hito 10 — Ayuda SAT para JRC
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
  services/
    validation.ts      # validación y normalización del JSON
    clients.ts         # carga + herencia de defaults
    checklist.ts       # lógica pura del checklist
  stores/
    clients.ts         # configuración de clientes
    session.ts         # cliente actual + checklist (sin persistencia)
  components/
    ClientSelect.vue   # desplegable de cliente
    SlotChecklist.vue  # avance + lista de documentos
    SlotItem.vue       # un documento (checkbox o contador ±)
    EmailPreview.vue   # Para / CC / asunto (solo lectura)
  assets/styles/       # CSS global con variables (claro/oscuro)
public/                # íconos PWA y favicon
scripts/               # generador de íconos (sin dependencias)
```

## Uso (Hito 2)

1. Elige un cliente en el desplegable. Se cargan sus documentos y sus datos
   de correo.
2. Marca cada documento que ya tienes. Los slots `multiple` usan un contador
   con botones **− / +** (sin límite). El avance cuenta documentos, no
   archivos.
3. Si cambias de cliente con marcas pendientes, la app pide confirmación y
   reinicia el checklist.
4. Los correos y el asunto se muestran **solo lectura** por ahora. Si `to`
   está vacío verás el aviso para agregarlo en `clients.json`.

> Nada se guarda en el teléfono: al recargar la app se empieza de cero.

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
- `satVerifyUrl`: portal del SAT que abre la ayuda de verificación.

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
- `pairsWith`: clave del documento con el que se empareja (p. ej. `"oc"`).
  Requiere `autoRenameTemplate`, por ejemplo `"Remision {pairedBaseName}"`.

> Los correos de **OSSA**, **Dicom** y **JRC** vienen vacíos (`[]`) a
> propósito: agrégalos en `src/data/clients.json` cuando los tengas. Pipas
> Ledesma ya incluye sus destinatarios de ejemplo.

## Despliegue

Es una app estática: publica la carpeta `dist/` en Netlify, Cloudflare Pages o
GitHub Pages (siempre con HTTPS para que funcione el service worker y el
compartir archivos).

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
