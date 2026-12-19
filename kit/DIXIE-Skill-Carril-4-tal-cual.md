---
name: carril-4
description: Método Carril 4 para crear en VideoExpress las piezas de un paquete «Proyecto» (PDF de tarjetas + ZIP de piezas cortadas). Rutina fija: descomprimir → leer el PDF → construir los prompts con la ETIQUETA delante con el builder v2 → subir las 4 piezas en un solo selector de archivos → por pieza, en orden C: foto, panel en orden (Advanced ON; Photorealistic (Cinematic), Creative solo si el tipo está mal; los dos enhancers OFF; duración por teclado), pegar etiqueta + párrafo Movimiento palabra por palabra → Create una sola vez. Dentro del marco todo el grid, sin comprobar resultados (la confirmación es solo la barra de mensaje). Numeración que nunca reinicia; recreaciones solo por orden de Jaime.
whenToUse: Jaime entrega un ZIP de piezas cortadas + el PDF del paquete (o dice «carril 4», «crea las piezas», «sube y crea C01…») Y dice GO. Sin paquete y sin GO no se crea nada.
---

# carril-4 · el método de creación de piezas en VideoExpress

**Regla LOAD ONLY:** este método **por sí solo nunca inicia una creación**. Solo se crea cuando **Jaime entrega un paquete (PDF + ZIP) Y dice «go»** (o «créamelos», «dale»). Cargar la skill, leer el PDF o tener el ZIP no es orden de crear. Si falta el paquete o falta el go, se para y se pregunta.

## 1 · El kit (herramientas)

Viven en `C:\Users\jaime\OneDrive\Documents\deepseek-harness\default-workspace\videoexpress\automation\` (copia de seguridad en `kit\` de esta skill). Se ejecutan con `node …` desde esa carpeta; Chrome abierto en `https://app.videoexpress.ai/` con CDP en el puerto **9333** (`abrir-chrome.cmd`).

| Archivo | Qué hace |
|---|---|
| `ui.mjs` | Se conecta a la pestaña de VideoExpress ya abierta por CDP (`attach`), saca la captura (`shot`), lee el texto de la página (`text`) y sale sin cerrar el navegador (`done`). Es el módulo que importan los otros tres. |
| `upload-picker.mjs` | Sube **todas las piezas a la vez** desde dentro del selector «Use from Library» (Select Image): clic en «Upload file» → un solo file chooser con los 4 archivos → espera a que las 4 miniaturas estén preparadas → «Upload files» → espera. No cierra el marco Create Video. |
| `psn.mjs` | Crea **una pieza**: abre el marco «Create Video From Prompt» si no está, «Use from Library» → elige la foto por su título exacto → «Choose», fija el panel en orden, pega el archivo de prompt (etiqueta + párrafo), captura, y pulsa **Create Video una sola vez**; confirma por la barra de mensaje. Uso: `node psn.mjs "<título-de-la-foto>" <duración> "prompts\PSN-Cxx-tag.txt" --create`. |
| `build_prompts_v2_con_etiqueta.py` | **El único builder.** Lee el texto del PDF (lo sanea), saca por pieza el **Movimiento** y la **Duración**, y escribe `prompts\PSN-Cxx-tag.txt` con la **etiqueta delante**: `Cxx — ` + párrafo. También guarda `piezas.json`. Verificado: reproduce idénticos los `-tag.txt` del run. |

**Nunca** se usa el builder original (`build_psn_prompts.py`): sus archivos salen sin etiqueta.

## 2 · Lectura del paquete

- Del **PDF**, en orden: Historia → Final de la historia → Actores → **Piezas en orden de historia** (la lista de trabajo: C01, C02, C03…).
- Cada tarjeta trae **Ángulo · Descripción · Emoción · Diálogo · Movimiento · Duración · Marcas** (FIRST / LAST / CIERRE).
- **Movimiento** es el prompt de VideoExpress ya terminado: se copia **palabra por palabra**; no se reescribe, acorta, traduce ni mejora (voz, diálogo y el final «no music» son candados).
- **La única cosa que se añade** es la etiqueta de la pieza delante: `C01 — `.
- **Foto ↔ tarjeta por el nombre:** `C03-P1-Abajo-izquierda.jpg` = tarjeta «C03 · Parte 1 · Abajo izquierda». C = orden de historia, P = parte, esquina = posición en el grid. Si un archivo no tiene tarjeta (o una tarjeta no tiene archivo): **parar y reportar**; nunca adivinar.
- Las **marcas** salen de la tarjeta, nunca de la foto. **FIRST** y **LAST** siguientes = **un solo video**: se usa la foto del FIRST y su Movimiento; el LAST es solo el cuadro de llegada (no se crea video aparte).
- El **ZIP solo trae piezas cortadas**; los grids viven en el PDF y nunca se suben.

## 3 · La rutina fija, en orden

1. **Descomprimir** el ZIP de piezas en `videoexpress\estudio\<proyecto>\piezas\` (con `Expand-Archive -Force`).
2. **Leer el PDF**: extraer el texto con `.tmp\extract_pdf.py` a `.tmp\psn.txt` (o el texto equivalente).
3. **Construir los prompts** con el builder v2: `python build_prompts_v2_con_etiqueta.py` → escribe `prompts\PSN-C0x-tag.txt` (etiqueta delante) y las duraciones.
4. **Subir las 4 piezas en un solo chooser**, dentro del marco: abrir «Create with AI» → «Create Video From Prompt» → «Use from Library» → el selector (Select Image) → `node upload-picker.mjs "<ruta1>,<ruta2>,<ruta3>,<ruta4>"`. Si el modal «Upload Media» se queda abierto tras confirmar, cerrarlo con **Close**.
5. **Por pieza, en orden C**, sin salir del marco:
   - **Foto**: `Use from Library` → el título exacto de la pieza → **Choose**.
   - **Panel en orden**:
     1. **Advanced Mode ON**.
     2. **Image Type: Photorealistic (Cinematic)**. Con Creative Mode ON el desplegable se bloquea en «Human»: **solo si el tipo está mal**, Creative **OFF** → elegir **Photorealistic (Cinematic)** → Creative **ON** → verificar que aguantó. El tipo se mantiene entre piezas: mirar primero; no tocar Creative si ya es Photorealistic.
     3. **Automatically enhance my image prompt: OFF** (se re-marca solo al salir y volver al marco; dentro del marco se queda OFF).
     4. **Automatically enhance my video prompt: OFF**.
     5. **Duración por teclado** al número de la tarjeta (8, 5 o 4): el número bajo el slider no responde a clics; se fija con las flechas del teclado y se confirma que el control muestra ese número.
   - **Pegar**: `Cxx — ` + el párrafo **Movimiento** del archivo `-tag.txt`, **palabra por palabra**. Nada más: ni etiquetas, ni campo de diálogo, ni descripción, ni ángulo.
   - **Create Video UNA vez**. Confirmación = la **barra de mensaje** del marco: «Your video will appear in your Media Library under the My Media tab when it's ready.»
6. **Seguir dentro del marco todo el grid** (las 4 piezas). **No comprobar nunca** resultados: sin ir a My AI Videos, sin polling, sin ver cómo salió el video — **comprobar es trabajo de Jaime**. La única confirmación es la barra de mensaje.

## 4 · Reglas duras

- **Dentro del marco** todo el grid; no navegar fuera de la pestaña de VideoExpress. Los dos enhancers se re-marcan si se sale y se vuelve: si VideoExpress expulsa del marco a mitad de grid, re-verificar los dos antes de la siguiente pieza.
- **Sin dry runs**: nunca dos pasadas por pieza. Se verifica dentro de la única pasada: foto + tipo + enhancers + duración + captura, y **Create una vez**.
- **Reutilizar los scripts**; jamás reescribir uno a mitad de run, ni escribir otro si ya hace el trabajo. Si un script falla **dos veces** en el mismo paso: **parar y reportar** el paso y el error, no parchear en círculos.
- **Nunca crear dos veces la misma pieza**; nunca reenviar una pieza que aún se está renderizando; nunca saltarse una en silencio.
- Si una pieza **falla** en la creación: terminar el grid, apuntar número y error, y reportarlo al final del grid (no reintentar en bucle).
- **No generar imágenes** (nunca Create Image); las fotos son las piezas del ZIP; los grids viven en el PDF.
- El **carril de imágenes** del marco **acumula** las fotos elegidas al no salir (1 → 2 → 3 → 4 en un grid de 4). Así corrió Carril 4.
- El **título del clip** son las primeras palabras del prompt: la **etiqueta delante** (`C01 — `) pone el número en el título y ordena las descargas.

## 5 · Numeración: nunca reinicia

- **Batch 1: C01–C04. Batch 2: C05–C08. Batch 3: C09–C12. Batch 4: C13–C16.**
- Cada número sale de **la tarjeta y del nombre del archivo**; **nunca** se renumeran.
- Si llega un batch **reiniciado** (vuelve a empezar en C01) mientras ya existen piezas anteriores: **parar y reportar antes de crear**.

## 6 · Recreaciones

Solo **por orden de Jaime**, **por número de pieza**. Para una recreación: **la misma foto, la misma etiqueta, el mismo párrafo** (palabra por palabra).

## 7 · Reporte

- **Una línea por pieza:** `C## — created, tag in` (o `C## — failed: <error>`).
- **Al final de cada grid:** lista de todas las piezas **no creadas**, con su motivo.
- Nada más en el reporte (sin valoraciones de calidad; el que comprueba es Jaime).

## 8 · Comandos del run (Carril 4)

```
# 1 descomprimir
Expand-Archive -Path "C:\Users\jaime\Downloads\piezas-<proyecto>.zip" -DestinationPath "...\videoexpress\estudio\<proyecto>\piezas" -Force

# 2 leer el PDF
python .tmp\extract_pdf.py "C:\Users\jaime\Downloads\<paquete>.pdf" ".tmp\psn.txt"

# 3 prompts con etiqueta (builder v2)
python videoexpress\automation\build_prompts_v2_con_etiqueta.py

# 4 subir las 4 piezas (con el selector abierto)
cd videoexpress\automation
node upload-picker.mjs "<ruta>C01-P1-Arriba-izquierda.jpg,<ruta>C02-P1-Arriba-derecha.jpg,<ruta>C03-P1-Abajo-izquierda.jpg,<ruta>C04-P1-Abajo-derecha.jpg"

# 5 crear (una vez por pieza, en orden C)
node psn.mjs "C01-P1-Arriba-izquierda" 8 "prompts\PSN-C01-tag.txt" --create
node psn.mjs "C02-P1-Arriba-derecha" 8 "prompts\PSN-C02-tag.txt" --create
node psn.mjs "C03-P1-Abajo-izquierda" 8 "prompts\PSN-C03-tag.txt" --create
node psn.mjs "C04-P1-Abajo-derecha" 5 "prompts\PSN-C04-tag.txt" --create
```

## 9 · Mapa de archivos

- Kit: `videoexpress\automation\ui.mjs`, `upload-picker.mjs`, `psn.mjs`, `build_prompts_v2_con_etiqueta.py`
- Copia del kit: `.dsh\skills\carril-4\kit\`
- Piezas: `videoexpress\estudio\<proyecto>\piezas\`
- Prompts: `videoexpress\automation\prompts\PSN-Cxx-tag.txt` (y `PSN-Cxx.txt` sin etiqueta: no se usa)
- Texto del PDF: `.tmp\psn.txt`
- Capturas: `videoexpress\automation\shots\`
