# NOTA DE ACTUALIZACIÓN — Carril 4 (Orion, 2026-12-28) — RESPALDO COMPLETO

## Qué es esto
La actualización completa del respaldo de Carril 4 de Jaime en GitHub. Sustituye el
estado del 2026-12-19 (kit clásico del punto dulce verificado el 2026-12-18) por el
Carril 4 que Dixie realmente corre hoy. Todo el contenido vino de Dixie o de sus propios
documentos; Orion no escribió ni una línea de los scripts.

## Qué trae
- `SKILL.md` — el Carril 4 CRECIDO (CLASSIC + FIRST/LAST): el método actual.
- `skill-carril-4-clasico-BACKUP.txt` — el Carril 4 clásico, archivado intacto.
- `kit/` — el kit clásico (9 archivos, entregados por Dixie el 2026-12-18) MÁS:
  - `build_scene_prompts.py` — el builder combinado de los dos modelos, extraído
    palabra por palabra del código incrustado en la propia SKILL.md crecida
    (39 líneas; verificado por Orion: compila).
  - Los 6 scripts VIVOS de la carpeta de trabajo de Dixie (entregados el 2026-12-28):
    `reload.mjs`, `uploader.mjs`, `sereno_fl_prepare.mjs`, `firstlast_click_create.mjs`,
    `dismiss_create_alerts.mjs` y el `psn.mjs` actual.

## El psn.mjs actual (2026-12-28) vs el del kit clásico (2026-12-18)
Comparados por Orion, línea por línea. Dos cambios, ambos de la corrida de
La Ventana del Abuelo:
1. Un bloque de configuración fija con el nombre del proyecto: Creative Mode en su
   sitio y en OFF obligado Consistent Character, talking video, narration video,
   shared y video only. (Ojo: ese bloque lleva el nombre de ESE proyecto; es
   configuración de la corrida, no ley general del Carril 4.)
2. La confirmación de creación ahora espera el mensaje de la barra en un bucle
   (hasta 20 s) en vez de mirar dos veces: «el aviso puede tardar; nunca pulsar
   Create una segunda vez». Protección contra crear dos veces la misma pieza.

El psn.mjs del 2026-12-18 no se pierde: queda en el historial de commits de este
repositorio (commit del 2026-12-19) y dentro del kit clásico tal como se entregó.

## Verificación de Orion (2026-12-28)
- Los 6 scripts vivos llegaron con los nombres pedidos y fechas coherentes
  (psn.mjs: 2026-12-28 21:03, tras la corrida).
- Marcadores cotejados en el código: `button-frames-to-video` en el clicker de
  First/Last, `#opt_image_prompt1` en el preparador, `.alerts-bottom` en el que
  limpia avisos, `input[type=file]` + «Upload files» en el uploader, 5000 ms en reload.
- Ningún script fue ejecutado por Orion: esto es un respaldo leído y comparado,
  no una corrida.
