---
name: carril-4
description: Carril 4, crecido para los dos modelos de VideoExpress. CLASSIC usa una imagen; FIRST/LAST usa dos. El modelo de cada escena sale de la cabecera del paquete, nunca de la escena anterior. Las imágenes se importan primero por Media Library; se cambia de panel por la etiqueta exacta y su señal; se crea una vez por escena y se para.
whenToUse: Cuando Jaime entrega un paquete con cabeceras de escena CLASSIC o FIRST/LAST y dice GO.
---

# carril-4 · la misma skill, crecida a CLASSIC + FIRST/LAST

El Carril 4 clásico está archivado intacto en `.dsh\skills\carril-4\skill-carril-4-clasico-BACKUP`. Esta es la misma skill, crecida: conserva el modelo CLASSIC y añade el modelo FIRST/LAST y el cambio entre los dos.

## THE MAP

El modelo de cada escena viene de la cabecera del paquete, con la forma `S# — CLASSIC` o `S# — FIRST/LAST`. Fijo el mapa al recibir el paquete. No deduzco el modelo de la escena anterior, ni del panel que quedó abierto.

Lo leí en las cabeceras de escena que venían en las instrucciones del paquete y en el TXT de prompts. En el run de El Sereno el mapa fue S1/S3/S5/S7 CLASSIC y S2/S4/S6/S8 FIRST/LAST.

Corro un builder una sola vez para escribir los prompts. El siguiente es el builder combinado de los dos que ejecuté: mismo parser de cabeceras, mismo trato de párrafos, y la misma regla de etiquetas. Las rutas del TXT se pasan por argumento.

```python
# build_scene_prompts.py — builder combinado de Carril 4
# Uso: python build_scene_prompts.py <PROMPTS.txt> <carpeta_salida>
import os
import re
import sys

if len(sys.argv) != 3:
    raise SystemExit("Uso: build_scene_prompts.py <PROMPTS.txt> <carpeta_salida>")

src, outdir = sys.argv[1], sys.argv[2]
os.makedirs(outdir, exist_ok=True)
lines = open(src, encoding="utf-8").read().splitlines()

headers = []
for i, line in enumerate(lines):
    m = re.match(r"^([A-Z]+\d+)\s+—\s+(CLASSIC|FIRST/LAST)\b", line.strip())
    if m:
        headers.append((i, m.group(1), m.group(2)))
if not headers:
    raise SystemExit("No encontré cabeceras de escena")

found = {}
for k, (start, scene_id, model) in enumerate(headers):
    end = headers[k + 1][0] if k + 1 < len(headers) else len(lines)
    block = lines[start + 1:end]
    pieces = [ln.strip() for ln in block if ln.strip() and not re.fullmatch(r"=+", ln.strip())]
    paragraph = " ".join(pieces).strip()
    if not paragraph:
        raise SystemExit("Sin prompt para " + scene_id)
    text = (scene_id + " — " + paragraph) if model == "CLASSIC" else paragraph
    path = os.path.join(outdir, scene_id + ".txt")
    with open(path, "w", encoding="utf-8", newline="\n") as fh:
        fh.write(text + "\n")
    if open(path, encoding="utf-8").read().strip() != text:
        raise SystemExit("No coincide " + scene_id)
    found[scene_id] = (model, len(text))
    print(scene_id, model, len(text))

print("MAP", found)
```

- CLASSIC: el prompt empieza con `S# — ` (la etiqueta de la escena) y después el párrafo.
- FIRST/LAST: el prompt es solo el párrafo, sin etiqueta.
- Para CLASSIC, la duración en segundos se toma de la misma cabecera de la escena.
- El `MAP` impreso es el mapa fijo de este paquete; no lo recalculo escena por escena.

## THE IMPORT

Importo **todas** las imágenes antes de la primera escena, en la Media Library; no dejo ninguna subida para el momento de crear una escena.

- Ruta: Media Library → My Media → carpeta Images → "Upload file" → "Upload files".
- **Import Media nunca sube archivos locales.** En el panel de Import Media no hay control de archivo local; solo Text to Speech, CloneVoice, Artistly, WebCam, Voice Recorder y Screen Recorder. Por eso el camino es Media Library.
- Subo en lotes de cuatro.
- **Antes de CADA lote hago `reload`.** Es mi arreglo propio: después del primer lote la librería ya está dentro de Images y la carpeta Images queda oculta para el uploader; recargar la deja visible otra vez.

```powershell
node reload.mjs
node uploader.mjs 'estudio/<proyecto>' 'imagen1,imagen2,imagen3,imagen4'
```

`reload.mjs` espera 5000 ms tras recargar. `uploader.mjs` pone los cuatro archivos en `input[type=file]`, espera 3500 ms, pulsa "Upload files" y **espera 12000 ms** antes de cerrar. Repito el par reload + uploader para cada lote de cuatro.

Las escenas CLASSIC no vuelven a subir su imagen: ya está en la librería. El script clásico la selecciona por su título exacto. Las escenas FIRST/LAST cargan sus dos imágenes de la librería.

## THE SWITCH

Antes de cada escena hago el cambio al modelo que pide su cabecera. Cierro lo que quedó abierto, abro el panel del modelo siguiente por su etiqueta exacta, compruebo su señal y limpio el toast de Create anterior. El cambio de panel no arrastra la imagen, el prompt ni el modelo de la escena anterior.

### CLASSIC → FIRST/LAST

- Cierro todo con el `closeAll` del preparador de FIRST/LAST: hasta 5 pasadas, 700 ms por pasada, usando `button.button-close-circle`, `button.button-close` o un botón Close/Cancel.
- Abro la tarjeta por la etiqueta exacta **`First Frame, Last Frame`** (busco el texto exacto; subo hasta un `button.btn-info` o `button.btn-primary`). Si la tarjeta no está, abro "Create with AI", espero 2500 ms y reintento.
- Espero hasta 12 s a un `.bbm-modal--open` con texto `/First Frame Prompt/`.
- Señal antes de preparar: dos campos vacíos (`#opt_image_prompt1`, `#opt_image_prompt2`) y los botones `First Frame from Library (beta)` y `Last Frame from Library (beta)`.
- Señal después de cargar: dos recuadros de imagen, lado a lado, con el mismo lugar y la luz cambiada.

### FIRST/LAST → CLASSIC

- El script clásico cierra lo que no es su panel: `closeStrays` recorre `.bbm-modal--open`, marca el panel de First Frame, Last Frame como `other` y lo cierra con `button.button-close`, `button.button-close-circle` o `button:has-text("Close")`; hasta 6 pasadas, 900 ms cada una.
- Abre `Create Video From Prompt` por la etiqueta exacta: pulsa "Create with AI", espera 2000 ms, pulsa la tarjeta `Create Video From Prompt`, espera 2500 ms y comprueba que la modal la contiene. Lo reintenta hasta 3 veces.
- Señal después de elegir la imagen: la modal muestra **`Create Video From Prompt`**. `psn.mjs` lo hace evidente en `modales tras Choose`.

### Toasts de Create anteriores

Antes de cada Create limpio el aviso de Create anterior para que la barra de mensaje que lea sea la de esta escena. El aviso está en `.alerts-bottom .alert` con el texto `/will appear in your Media Library/i`; pulso su `button.close`. Hasta 3 pasadas, 400 ms cada una; paro en cuanto el texto desaparece. En El Sereno, el recuento por escena fue 0, 1, 0, 1, 0, 1, 0 (S2 a S8).

## MODEL A — CLASSIC

Cuando la cabecera dice CLASSIC, uso el script clásico `videoexpress/automation/psn.mjs` tal como corrió. La imagen ya está en la librería; el prompt viene del builder con su etiqueta `S# — `.

```powershell
node psn.mjs "<título-exacto-de-la-foto>" <duración-en-segundos> "<promptFile>" --create
```

El recorrido ejecutado:

1. Abre/cierra al panel `Create Video From Prompt`.
2. Pulsa **Use from Library**, espera 2500 ms. Selecciona la foto por su **título exacto**. Si no la ve, entra en la carpeta Images con esperas de 2500 ms, y si hace falta defiende el selector con hasta 12 desplazamientos de 600 ms. Pulsa la foto, espera 900 ms; pulsa **Choose**, espera 1800 ms.
3. Pone Landscape 16:9 si no está activo; espera 500 ms.
4. Pone **Advanced Mode ON**.
5. Si el tipo no es **Photorealistic (Cinematic)**: **Creative Mode OFF**, elige Photorealistic, espera 600 ms, **Creative Mode ON** y verifica. En las cuatro escenas CLASSIC de El Sereno el tipo inicial era Human, así que el OFF → ON ocurrió en todas.
6. Apaga **Automatically enhance my image prompt**: OFF.
7. Apaga **Automatically enhance my video prompt**: OFF.
8. Activa **manual video length**, enfoca `#opt_video_duration` y fija la duración **con el teclado** hasta que el número sea el de la cabecera. En este run el valor de teclado coincidió; no se usó el fallback.
9. Pega en `#opt_video_prompt` el contenido exacto del prompt (con la etiqueta CLASSIC incluida) y comprueba `inputValue() === promptText`.
10. Pulsa **una sola vez** `button.button-generate-video-submit`.
11. Espera 2000 ms; si no hay mensaje, espera 1500 ms más. Lee la barra de mensaje `/will appear in your Media Library/i`. No espera el render, no abre My AI Videos.

Esperas exactas del script clásico: 2500 ms tras Use from Library; 2500 ms por clic de carpeta; 900 ms tras la foto; 1800 ms tras Choose; 500 ms tras fijar el formato y tras cada cambio de checkbox; 600 ms al cambiar el tipo y antes de la duración; 2000 + 1500 ms después de Create.

## MODEL B — FIRST/LAST

Cuando la cabecera dice FIRST/LAST, uso el preparador `sereno_fl_prepare.mjs` y el clicker `firstlast_click_create.mjs` tal como corrieron. La pareja ya está en la librería; el prompt es el párrafo del TXT, sin etiqueta.

```powershell
node .tmp\sereno_fl_prepare.mjs <ID>
node .tmp\dismiss_create_alerts.mjs
node .tmp\firstlast_click_create.mjs
```

`sereno_fl_prepare` abre y prepara el panel; `firstlast_click_create` pulsa Create una sola vez. El `dismiss` es el que limpia el toast anterior.

El recorrido ejecutado:

1. Entro al panel como dice THE SWITCH y verifico sus señales.
2. Pongo Landscape 16:9.
3. Abro `First Frame from Library (beta)` y elijo `<ID>-FIRST` por su título exacto visible; luego hago lo mismo con `Last Frame from Library (beta)` y `<ID>-LAST`.
4. El selector: espero 2000 ms tras abrirse; si el título no aparece, hago clic en Images y espero 3000 ms; como máximo dos intentos de carpeta. Tras elegir el título espero 900 ms, pulso Choose y espero 2500 ms. Si el botón Choose sigue deshabilitado, intento el clic del tile y espero 900 ms más.
5. Confirmo que hay dos previews cargadas (1344×756 en este run). Las dos imágenes tienen que ser el mismo lugar; solo cambia la luz.
6. Compruebo por valor que `#opt_image_prompt1` y `#opt_image_prompt2` están vacíos. No escribo en ellos. No pulso Create First Image ni Create Last Image.
7. `Reference Photo Type`: **Human**.
8. **Advanced Mode: OFF**. **Use Consistent Character: OFF**.
9. El control `#opt_video_duration` estaba oculto en las cuatro escenas FIRST/LAST (`isVisible()` falso), así que no fijo duración y sigo. Si apareciera, la instrucción del paquete es poner 8 segundos con el teclado.
10. Pego en `#opt_video_prompt` el párrafo exacto del TXT (sin etiqueta) y compruebo `inputValue() === promptText`.
11. Limpio el toast anterior (THE SWITCH) y pulso **una sola vez** `button.button-frames-to-video` con `firstlast_click_create.mjs`. Espera 3000 ms y lee la barra `/will appear in your Media Library/i`. No espera el render.

Esperas exactas: closeAll 5 pasadas × 700 ms; apertura de tarjeta 2500 ms si hace falta; hasta 12 s para el panel; 2 s tras abrir el picker; 3 s por intento de Images, hasta 2 intentos; 900 ms tras elegir el título; 2500 ms tras Choose; 3 s tras Create.

## THE FAILURE TABLE

Líneas referidas a la versión que corrió. `archivo:línea` salvo donde la falla fue de recorrido y no de excepción de código.

| Harvest | Falla | Dónde | Arreglo que quedó |
|---|---|---|---|
| First/Last | Run 1 parado en Step 1: el panel no tenía recuadros de imagen ni subida local; los campos, botones y Create sí. | Recorrido/patch; observado con `firstlast_open_inspect.mjs:51-72` (no es una excepción del script). | El patch de Jaime: First Frame, Last Frame se carga desde Media Library, no desde el panel. |
| First/Last | Import Media no dio archivo local: no apareció chooser y `input[type=file]` era 0. | `upload35.mjs:37-43` | Usar Media Library → My Media → Images → Upload file (`uploader.mjs`). Import Media nunca sube archivos locales. |
| First/Last | `probe-importpanel.mjs` imprimió `[]`: su selector de panel no encontró el panel. | `probe-importpanel.mjs:19` | Leer el panel con `step-import.mjs`. El panel no tenía subida de archivo local. |
| First/Last | `firstlast_run.mjs` v1 no encontró F1-FIRST en la picker. | `firstlast_run.mjs` v1:71 | Versión final: esperar 2 s tras abrir la picker y, si falta el título, clic en Images con 3 s, hasta 2 intentos. |
| First/Last | `firstlast_run.mjs` v2 falló igual; el intento de detectar Upload file y clicar Images hasta 4 veces no curó la carrera. | `firstlast_run.mjs` v2:74 | La versión final espera 2 s y hace los reintentos de Images con 3 s. |
| First/Last | El botón Create Video no se encontró por rol (`getByRole`). | `firstlast_click_create.mjs` v1:5 | Usar el selector de clase `button.button-frames-to-video` (versión final). |
| El Sereno | Lotes 2 y 3 de import fallaron: el `.library-folder` Images quedó oculto tras estar ya dentro de Images. | `uploader.mjs:24` | `reload.mjs` antes de cada lote. Después de recargar, el mismo selector funcionó y los dos lotes subieron. |
| El Sereno | No se abrió el PDF para leer las cabeceras; el paquete pedía leerlas también allí. | Sin script: omisión de recorrido. | Sin arreglo aplicado en ese run. El mapa usado salió de DIXIE + PROMPTS TXT y dio la alternancia correcta. |
| El Sereno | Las escenas CLASSIC no subieron su imagen dentro del diálogo de creación: importé las 12 primero y luego seleccioné por título. | Sin script: recorrido de importación (Media Library). | Esta skill fija THE IMPORT: todas las imágenes primero por Media Library; CLASSIC solo selecciona su imagen. |

### Notas de cambio y de fallos no técnicos

- **Ningún switch falló.** Clásico → First/Last: `closeAll` cerró la modal clásica y abrió la tarjeta exacta. First/Last → Clásico: `closeStrays` de `psn.mjs` cerró el panel FIRST/LAST; el log de S3/S5/S7 empezó con ese panel y tras Choose mostró `Create Video From Prompt`. Ese fue el único punto de duda en los switches; se confirmó en el primer regreso y no hizo falta un turno extra.
- **El chooser mostró nombres además de miniaturas**, al contrario de una nota del First/Last; no fue una falla. Se eligió por título visible.
- **No hubo reintento de subida de una imagen**. El uploader que subió los lotes fue el real; los dos fallos del uploader de El Sereno fueron de visibilidad de la carpeta, no del servidor.
- **No se reemplazó ningún script a mitad del run.** El mismo `uploader.mjs` sirvió para las invocaciones buenas y para las dos malas.

## THE REPORT

Al terminar, reporto una línea por escena, en orden, con su modelo:

```text
S1 created (classic)
S2 created (first/last)
```

…y así hasta la última escena. **Después paro. No espero renders, no abro My AI Videos, no compruebo resultados.**

### Recreaciones

Solo si Jaime lo ordena, y por el número de escena. Recreo esa escena en **su propio modelo**, nunca en el otro: `Recreate S3` va por CLASSIC; `Recreate S4` va por FIRST/LAST. Uso la misma imagen o las mismas dos imágenes y el mismo prompt del TXT, una sola vez, y reporto el ID nuevo. Si el video recreado muestra el mismo defecto, paro: la falla está en el prompt y Jaime lo lleva a Orion.
