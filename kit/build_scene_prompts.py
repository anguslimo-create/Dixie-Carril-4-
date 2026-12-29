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
