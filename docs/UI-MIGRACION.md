# UI-MIGRACIÓN — Hitos 12A y 12B (refactor visual)

> Inventario de **todos** los elementos de interfaz que existían antes del
> refactor y su ubicación nueva. Es la garantía de que nada se perdió: cada
> sección, botón, aviso, campo e indicador tiene un destino explícito. La
> sección 2 refleja la ubicación **final** tras el Hito 12B.
>
> El refactor es **solo visual y de organización**. No cambia lógica de
> `src/services`, `src/stores` (salvo el nuevo `stores/ui.ts`, visual, y las
> funciones puras de presentación en `services/uiSummary.ts`), nombres finales,
> validaciones, emparejamiento, `mailto:`, PWA ni `clients.json`.
>
> **Estado:** 12A y 12B se fusionaron a `main` en el merge `4516d6c`. Después,
> `f8b05e9` cambió únicamente las direcciones de correo de
> `src/data/clients.json` y `31713d9` desacopló las pruebas de esos valores; no
> son cambios del refactor visual.

## 1. Estructura nueva de la pantalla principal

De arriba hacia abajo:

1. **Encabezado compacto**: nombre pequeño de la app, selector de cliente y
   botón **Menú** (texto + ícono hamburguesa, ≥44 px) a la derecha.
2. **Franja de progreso** de una línea: `3 de 4 documentos · 2.3 MB` y, si
   faltan requeridos, `Faltan: Remisión, OC +N`. Toda la franja abre el panel
   **Documentos**.
3. **Acciones de carga**: botones grandes **Agregar archivos** y **Tomar foto**.
4. **Lista de archivos** con tarjetas compactas: miniatura o ícono, nombre
   final, tamaño, selector de documento y acciones principales visibles. Se
   agrupa en **Sin asignar** y un grupo por documento con archivos.
5. **Fila de chips de herramientas** (sin scroll horizontal): **Correo**,
   **Datos del XML** o **XML y SAT**, **Resumen del ZIP**, **Documentos** y,
   solo si el perfil lo usa, **Emparejar**.
6. **Barra fija inferior**: acción principal que alterna **Generar ZIP** /
   **Descargar ZIP**, acción secundaria **Abrir Gmail con el correo listo** y
   una línea de estado.
7. **Línea de aviso crítico**: si el ZIP está bloqueado, un solo renglón con
   **Revisar** que abre el panel **Resumen del ZIP**.

Los avisos flotantes de PWA y de errores globales siguen arriba, fuera del
flujo y sin bloquear (sin cambios).

## 2. Destino por elemento

### 2.1 `App.vue`

| Elemento actual | Destino nuevo |
| --- | --- |
| Eyebrow «Empaquetador» | Encabezado compacto (nombre pequeño de la app). |
| Título «Entregas listas para enviar» | Se retira del encabezado; el texto de uso vive en **Menú → Cómo se usa**. |
| Subtítulo «Hito 11 · PWA, robustez móvil y documentación» | Se retira (texto de estado de desarrollo, no de negocio). |
| Contenedor de avisos globales (`GlobalErrorNotice`, `PwaUpdateNotice`) | Sin cambios: fijo arriba, no bloqueante. |
| Tarjeta de error de configuración (`No se pudo cargar la configuración` + lista de errores) | Sin cambios: sigue en la pantalla principal, porque sin JSON válido no hay app. |
| Tarjeta «Avisos de configuración» (global) | **Menú → Avisos de configuración** (lista completa) + insignia con contador en el botón **Menú**. |
| Tarjeta «Elige un cliente» | `EmptyState`: «Elige un cliente para empezar» cuando no hay cliente. |
| `ClientSelect` | Encabezado compacto (selector inline). |
| `WorkspacePanel` | Pantalla principal, bloque **Lista de archivos** (sin el selector de archivos ni el resumen, que suben de nivel). |
| `PairingPanel` | Panel **Emparejar** (solo perfiles con `pairsWith`). |
| `CfdiInfoPanel` | Panel **Datos del XML** (perfiles sin SAT) o panel **XML y SAT** (perfiles con `showSatHelper`). |
| `SatHelper` | Panel **XML y SAT** (solo perfiles con `showSatHelper`). |
| `SlotChecklist` | Panel **Documentos**. |
| `EmailForm` | Panel **Correo**. |
| `ZipSummary` | Panel **Resumen del ZIP**. |
| `ZipActions` | Barra fija inferior (solo acciones y estado). El resto de su contenido se reubica según la tabla 2.6. |
| Pie «Todo se procesa en tu teléfono. Nada se sube a un servidor.» | **Menú → Cómo se usa** (nota de privacidad). |

### 2.2 `ClientSelect.vue`

| Elemento actual | Destino nuevo |
| --- | --- |
| Tarjeta «Cliente» + texto «Elige para quién es esta entrega.» | Encabezado compacto; el texto pasa a **Menú → Cómo se usa** (paso 1). |
| Etiqueta «Perfil de cliente» | Etiqueta visualmente oculta del selector del encabezado (sigue accesible). |
| Selector con «Selecciona un cliente» y los perfiles | Igual, en el encabezado compacto. |
| Confirmación nativa al cambiar de cliente con marcas/archivos | Sin cambios (misma función y texto). |

### 2.3 `FilePicker.vue` y `WorkspacePanel.vue`

| Elemento actual | Destino nuevo |
| --- | --- |
| Botón **Agregar archivos** | Acciones de carga, sobre la lista de archivos. |
| Botón **Tomar foto** | Acciones de carga, sobre la lista de archivos. |
| Ayuda «PDF, XML o imágenes… nada se sube a internet.» | Acciones de carga (texto breve). |
| Título «Archivos de la entrega» + párrafo introductorio | La lista conserva un título breve; el párrafo completo pasa a **Menú → Cómo se usa** (pasos 1–2). |
| Resumen `N archivos · tamaño` | Franja de progreso (documentos listos + tamaño). |
| Aviso de más de 25 MB | Se conserva en **Resumen del ZIP** (advertencia del plan) y en la línea de estado/insignia ámbar del chip **Resumen del ZIP**; deja de repetirse como banner en la lista. |
| Aviso de nombres repetidos + explicación | Línea de aviso crítico con **Revisar** → panel **Resumen del ZIP** (ahí están los botones «Agregar sufijo»). |
| Aviso de error de emparejamiento | Se conserva en la lista, junto a la tarjeta que lo provocó (aviso local temporal). |
| Aviso de archivos duplicados omitidos + botón **Entendido** | Se conserva en la lista, justo después de cargar (aviso local descartable). |
| Encabezado **Sin asignar (N)** + texto «Todos los archivos tienen…» | Grupo **Sin asignar** con contador compacto; el texto «todos asignados» se retira porque los grupos por documento lo hacen evidente. |
| Encabezado **Asignados (N)** | Se reemplaza por **un grupo por documento** con sus archivos y contador, en el orden del perfil. |
| Estado vacío «Aún no has agregado archivos.» | `EmptyState`: «Agrega tus archivos para empezar» con ayuda breve. |
| `ImagePreview` (vista ampliada) | Sin cambios; se abre desde las tarjetas y desde el panel **Emparejar**. |

### 2.4 `FileCard.vue` y `RenameField.vue` (rediseño en 12B)

| Elemento actual | Destino nuevo |
| --- | --- |
| Miniatura / vista ampliada | Miniatura compacta de 48–56 px; toca para ampliar. En PDF/XML/otros, el ícono abre el archivo. |
| Botón **Abrir** (PDF/XML/otros) | El ícono de la tarjeta abre el archivo; **Abrir archivo** también está en **Más opciones**. |
| Nombre final, tipo MIME, tamaño | Nombre final con recorte a dos líneas y nombre completo en `title`; debajo, solo el tamaño. El tipo se representa con el ícono/miniatura. |
| Insignias **Convertido a PDF**, tamaños antes/después | Insignia corta **Convertido a PDF**; el detalle de tamaños se retira de la tarjeta. |
| Texto «Original: … → Final: …» | Se retira; el nombre final ya está en la tarjeta y en el **Resumen del ZIP**. El original se conserva en el editor de renombrado. |
| Insignias **Asignado**, **Sin asignar**, **Nombre automático**, **Fuera del ZIP** | Insignias cortas: **Sin asignar**, **Nombre repetido**, **Convertido a PDF**, **Nombre automático (2)** y **HEIC: sin vista previa**. |
| Avisos HEIC, vista previa fallida, conversión no disponible, PDF más pesado, error de conversión | Solo se conserva el **error de conversión** (es accionable). HEIC queda como insignia; el resto se resume en el **Resumen del ZIP**. |
| Avisos de pareja inválida, sufijo automático, nombre truncado | Nota de una línea junto al selector de emparejamiento; el sufijo se ve en la insignia **Nombre automático (2)**. |
| Nota de nombre manual/restaurado + **Usar nombre automático** | Nota breve en la tarjeta; **Usar nombre automático** vive en **Más opciones**. |
| Progreso «Convirtiendo a PDF…» | Sin cambios (estado local de la tarjeta). |
| Aviso de colisión + **Agregar sufijo (2)** | Insignia **Nombre repetido** en la tarjeta; **Agregar sufijo (2)** en **Más opciones** y en el **Resumen del ZIP**. |
| `RenameField` completo (título, original, campo, extensión fija, ayuda, error, vista previa, sugerencias, **Aceptar**, **Cancelar**, **Restaurar nombre original**) | Sin cambios; se abre inline desde **Renombrar** y conserva foco, scroll y chips. |
| Selector **¿Qué documento es?** | Sin cambios; sigue visible en la tarjeta compacta. |
| Selector **Emparejar con: …** + vista previa de la pareja | Sin cambios; visible solo en perfiles con `pairsWith`. |
| Casilla **Incluir en el ZIP** | **Más opciones**. |
| Botones **Convertir a PDF**, **Deshacer conversión**, **Renombrar** | Siempre visibles. **Convertir/Deshacer** solo aparece en JPEG/PNG o cuando hay conversión. |
| Botón **Quitar** | **Quitar archivo** en **Más opciones**, con la misma confirmación nativa. |
| — | Nuevo **Más opciones (⋯)** con `aria-expanded`: incluir en el ZIP, abrir archivo, restaurar nombre original, usar nombre automático, agregar sufijo y quitar. |

### 2.5 `SlotChecklist.vue` y `SlotItem.vue`

| Elemento actual | Destino nuevo |
| --- | --- |
| Tarjeta «Documentos de la entrega» + texto explicativo | Panel **Documentos**; el título lo pone el encabezado de la hoja, sin repetir `<h2>`. |
| Barra de progreso, texto `X de Y documentos listos`, `Requeridos: X de Y` | Se conserva en el panel **Documentos**; la franja de la pantalla principal muestra el resumen de una línea. |
| Lista de documentos (`SlotItem`) | Sin cambios dentro del panel **Documentos**. |
| Insignias **Requerido/Opcional**, **Múltiple**, **Listo/Falta/Sin archivo** | Sin cambios. |
| Nombres de archivos asignados y «Sin archivos asignados.» | El slot muestra **íconos de tipo y conteos**, no los nombres finales (viven en las tarjetas y en el **Resumen del ZIP**). |
| Aviso de documento simple con varios archivos | Se retira del slot; el exceso se resume en el **Resumen del ZIP** como advertencia. |
| Contador múltiple − / +, texto de marcas manuales | Sin cambios. |
| Casilla «Marcar como listo sin archivo» | Sin cambios. |
| Avisos «Falta marcar: …», «Opcionales sin marcar: …», «Checklist completo.» | Sin cambios dentro del panel **Documentos**. |

### 2.6 `ZipSummary.vue` y `ZipActions.vue`

| Elemento actual | Destino nuevo |
| --- | --- |
| Tarjeta «Resumen del ZIP» + texto | Panel **Resumen del ZIP**; el título lo pone el encabezado de la hoja, sin repetir `<h2>`. |
| Filas **Nombre del ZIP** y **Total / N archivos · tamaño** | Panel **Resumen del ZIP**. |
| Encabezado **Archivos incluidos (N)**, lista con nombre/documento/tamaño, insignia **Sin asignar**, estado vacío | Panel **Resumen del ZIP**; se retiran el contador del encabezado y la insignia **Sin asignar** duplicada. |
| Bloqueos (`No se puede generar…`) y lista | Panel **Resumen del ZIP** + línea de aviso crítico con **Revisar** en la pantalla principal. |
| Colisiones y botones **Agregar sufijo a …** | Panel **Resumen del ZIP**. |
| Advertencias (no bloquean) | Panel **Resumen del ZIP** + insignia ámbar en el chip del ZIP. |
| Tarjeta «ZIP y envío» + texto | Barra fija inferior y panel **Resumen del ZIP** (estado y advertencias). |
| Aviso **El ZIP quedó desactualizado** | Línea de estado de la barra fija (`Desactualizado · Vuelve a generarlo`) y panel **Resumen del ZIP** sigue reflejando el estado del plan. |
| Progreso «Generando ZIP… X de Y» | Línea de estado de la barra fija. |
| Error de generación del ZIP | Línea de estado de la barra fija (tono error) y aviso global si aplica. |
| Mensaje **ZIP listo…** / **ZIP descargado…** | Línea de estado de la barra fija. |
| Botones **Generar ZIP** / **Descargar ZIP** (tarjeta) | Acción principal de la barra fija (alterna según el estado). |
| Enlace **Abrir Gmail con el correo listo** (tarjeta) | Acción secundaria de la barra fija y dentro del panel **Correo** (se conserva el existente de `EmailForm`). |
| Botón **Empezar de nuevo** | **Menú → Empezar de nuevo** (misma confirmación nativa y mismo efecto). |
| Ayuda «Después de descargar… adjúntalo en Gmail» | Barra fija (texto corto) y panel **Correo**. |
| Ayuda «El botón Generar se habilita…» | Panel **Resumen del ZIP** (los bloqueos explican el motivo) y línea de estado. |
| Filas **Para / CC / Asunto** con botones Copiar (duplicadas de `EmailForm`) | Panel **Correo** (ya existían ahí con los mismos botones Copiar); se evita el duplicado. |
| Ayuda «Si Gmail no toma el asunto… usa Copiar» | Panel **Correo**. |
| Barra fija actual (Generar, Descargar, Gmail) | Se conserva como barra fija, con acción principal alterna y línea de estado nueva. |

### 2.7 `CfdiInfoPanel.vue` y `SatHelper.vue`

| Elemento actual | Destino nuevo |
| --- | --- |
| Tarjeta «Datos del XML» | Panel **Datos del XML** (perfiles sin SAT) o **XML y SAT** (perfiles con SAT); el título lo pone el encabezado de la hoja. |
| Archivo leído, «Leyendo el XML…», error + ayuda | Se conservan en ambos paneles. |
| Sufijo del UUID destacado + **Copiar sufijo** | Se conserva en ambos paneles. |
| UUID completo, RFC Emisor, RFC Receptor + botones Copiar | Se conservan en ambos paneles. |
| Advertencias del XML | Se conservan en ambos paneles. |
| Tarjeta «Ayuda para la consulta del SAT» + texto | Panel **XML y SAT** (solo `showSatHelper`). |
| Aviso de URL inválida / botón **Abrir portal del SAT** | Panel **XML y SAT**. |
| Aviso sin XML de la ayuda SAT | Panel **XML y SAT**. |
| Campos de la ayuda SAT (Folio fiscal/UUID, RFC Emisor, RFC Receptor con Copiar) | En el panel combinado **no se repiten**: los mismos valores y botones Copiar ya están en `CfdiInfoPanel` (UUID completo y RFC). `SatHelper` oculta sus campos en modo combinado. |
| Guía de 4 pasos | Panel **XML y SAT**. |

### 2.8 `PairingPanel.vue`

| Elemento actual | Destino nuevo |
| --- | --- |
| Tarjeta «Emparejamiento de documentos» + texto | Panel **Emparejar** (solo perfiles con `pairsWith`); el título lo pone el encabezado de la hoja. Los nombres y avisos se conservan aquí porque son necesarios para emparejar. |
| Título por sección `destino ↔ origen`, avisos, grupos con miniaturas/nombres | Sin cambios dentro del panel. |
| «Todavía no hay archivos emparejados.» | Sin cambios. |
| Listas **sin emparejar / sin pareja** con conteos | Sin cambios. |
| Botón **Emparejar por orden de carga** + ayuda + confirmación | Sin cambios. |
| Mensaje de resultado del emparejamiento | Sin cambios. |
| `ImagePreview` del panel | Sin cambios (el modal queda por encima del panel). |

### 2.9 `EmailForm.vue`

| Elemento actual | Destino nuevo |
| --- | --- |
| Tarjeta «Correo» + texto «Datos precargados de …» | Panel **Correo**; el título lo pone el encabezado de la hoja, sin repetir `<h2>`. |
| **Para**: etiqueta con contador, Copiar, chips con quitar, aviso sin destinatarios, campo + **Agregar**, errores de inválidos/duplicados | Sin cambios dentro del panel. |
| **CC**: etiqueta con contador, Copiar, chips, ayuda, campo + **Agregar**, errores, **Restaurar destinatarios del perfil** | Sin cambios dentro del panel. |
| **Asunto**: etiqueta, Copiar, campo, ayuda automático/manual, aviso de variables, **Restaurar asunto automático** | Sin cambios dentro del panel. |
| Nota «Cuerpo: solo el ZIP adjunto.» | Sin cambios. |
| **Abrir Gmail con el correo listo** + ayuda + aviso de `mailto:` largo | Sin cambios dentro del panel. |
| Nombre del ZIP y avisos de variables | Sin cambios dentro del panel. |
| Resumen mínimo del chip | Chip **Correo**: `Para N · CC N`. |

### 2.10 `PwaUpdateNotice`, `GlobalErrorNotice`, `ImagePreview`

| Elemento actual | Destino nuevo |
| --- | --- |
| Avisos de versión nueva / lista sin conexión | Sin cambios (arriba, no bloqueantes). |
| Error global descartable | Sin cambios. |
| Vista ampliada de imagen | Sin cambios; z-index por encima del panel. |

## 3. Repeticiones eliminadas y ubicación final

| Dato | Antes se veía en | Ubicación final |
| --- | --- | --- |
| Advertencias y bloqueos del ZIP | Lista de archivos, chip, línea de aviso y resumen | Solo **Resumen del ZIP**; la franja/insignias solo señalan que hay algo que revisar. |
| Nombres finales de archivos | Tarjeta, checklist/`SlotItem`, resumen del ZIP | Tarjeta y **Resumen del ZIP**. El slot muestra íconos y conteos. |
| UUID y RFC | Panel **Datos del XML** y ayuda SAT | Solo **Datos del XML**; la ayuda SAT oculta sus campos en modo combinado. |
| Estado del ZIP | Barra fija, tarjeta de resumen y avisos | Solo la **barra fija**; el resumen muestra el plan y los bloqueos. |
| Progreso del checklist | Franja, chip **Documentos** y panel **Documentos** | Franja (una línea) y panel **Documentos**. El chip solo abre el panel. |
| Correo (Para/CC/Asunto) | Panel **Correo** y antigua tarjeta del ZIP | Solo panel **Correo** y chip resumen `Para N · CC N`. |
| Títulos de panel | Encabezado de la hoja + `<h2>` interno | Solo el encabezado de la hoja. |
| Contador de archivos incluidos | Encabezado del resumen y filas con insignia **Sin asignar** | El resumen ya lista cada archivo con su documento; se retiran el contador y la insignia duplicada. |

## 4. Nuevos elementos de 12A y 12B

| Elemento | Dónde | Fuente |
| --- | --- | --- |
| `ProgressStrip` (franja de una línea) | Pantalla principal | `services/uiSummary.ts` (puro). |
| Chips de herramientas con insignias | Pantalla principal | `services/uiSummary.ts` (puro). |
| Línea de aviso crítico + **Revisar** | Pantalla principal | `services/uiSummary.ts` (puro) + `zip.plan.blockers`. |
| `BottomSheet` reutilizable | Todos los paneles | Componente nuevo. |
| `AppMenu` | Panel **Menú** | Componente nuevo. |
| `stores/ui.ts` | Estado visual de panel y menú | Store nuevo, sin persistencia. |
| `EmptyState.vue` | Pantalla sin cliente y lista sin archivos | Componente nuevo con SVG inline, sin dependencias. |
| `buildFileBadges` | Tarjeta de archivo | `services/uiSummary.ts` (puro, 12B). |
| `buildPairingNameNote` | Tarjeta de archivo emparejada | `services/uiSummary.ts` (puro, 12B). |

## 5. Lo que no cambia (comprobación)

- `src/services/*` y `src/stores/*` existentes: sin cambios de lógica; solo se
  agregaron funciones puras de presentación en `services/uiSummary.ts` y el
  estado visual `stores/ui.ts`.
- `src/data/clients.json`: sin cambios en el refactor; el cambio posterior de
  correos (`f8b05e9`) es independiente.
- Reglas de nombres, colisiones, emparejamiento, CFDI, correo, ZIP y PWA:
  intactas.
- Las 270 pruebas existentes al cerrar 12A: intactas y en verde. Al cerrar 12B
  eran **283 pruebas en 25 archivos** (270 existentes + 13 nuevas de la tarjeta).
  El estado vigente de `main` es **283 pruebas en 25 archivos**.
- Sin dependencias nuevas y sin `localStorage`.
