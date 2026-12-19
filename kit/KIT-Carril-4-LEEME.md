# KIT CARRIL 4 — los scripts de Dixie (entregados por ella, 2026-12-18)

Los archivos exactos con los que Dixie corrió el Carril 4 (4 videos en 6 min 43 s). Guardados tal cual llegaron, sin tocar una línea.

## Qué hace cada uno
- **`psn.mjs`** — crea UNA pieza en VideoExpress: elige la foto por nombre en la librería, pone formato 16:9, revisa el tipo y solo toca Creative si no es Photorealistic, apaga los dos mejoradores, pone la duración con el teclado, pega el prompt y crea. Uso: `node psn.mjs <imageTitle> <duration> <promptFile> [--create]` (sin `--create` se detiene antes de crear, con captura).
- **`upload-picker.mjs`** — sube los archivos desde el selector «Use from Library» sin cerrar el modal de crear. Uso: `node upload-picker.mjs <file1,file2,...>`.
- **`build_psn_prompts.py`** — lee el texto del PDF del paquete y saca un `.txt` por pieza con su párrafo de Movimiento y su duración.

## `ui.mjs` — RECIBIDO (2026-12-18 23:52), kit completo
Los dos `.mjs` importan `attach` y `shot` de `./ui.mjs` (la conexión con el Chrome del puerto 9333 y las capturas). Jaime se lo pidió y Dixie lo entregó; está guardado en esta carpeta. **El kit corre completo: 4 archivos + la v2.**

## Ojos honestos (leídos en el código, 2026-12-18)
- **La etiqueta C## no la pone el código:** el constructor escribe SOLO el párrafo de Movimiento en cada `.txt`, y `psn.mjs` pega el archivo tal cual. Si los títulos de VE salen con «C01 — », Dixie la agregó por otro camino en esa corrida; si no salen, el arreglo es de una línea: anteponer la etiqueta al escribir cada `.txt`.
- **`build_psn_prompts.py` trae las rutas y el nombre de ESTE proyecto** («Proyecto sin nombre», de ahí «psn») escritos dentro. Para otro proyecto cambian esas rutas; los dos `.mjs` sí son generales.
- `psn.mjs` fija el formato **Landscape 16:9** en el código; un proyecto 9:16 necesitaría tocar esa línea.

## Cómo se usa el kit
A una Dixie nueva se le da: (1) las directrices del Carril 4 (`../instrucciones-dixie-leer-y-crear-en-ve.txt`), (2) estos scripts, (3) el paquete (PDF + ZIP por grid). Con los scripts ya en la mano, no explora ni reescribe nada: corre.
