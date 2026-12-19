import re, json, os
# V2 — único cambio contra el original de Dixie: cada archivo de prompt nace con su
# etiqueta «C01 — » al frente, para que VideoExpress titule el video con ella y las
# descargas lleguen organizadas. Todo lo demás, idéntico.
src = r'C:\Users\jaime\OneDrive\Documents\deepseek-harness\default-workspace\.tmp\psn-clean.txt'
txt = open(src, encoding='utf-8').read()
lines = [l.rstrip() for l in txt.splitlines()]
# localizar bloques por pieza
blocks = []
i = 0
while i < len(lines):
    m = re.match(r'^(C\d\d) · Parte (\d+) · ([^·]+) · Marcas:\s*(.*)$', lines[i].strip())
    if m:
        blocks.append((m.group(1), m.group(3).strip(), lines[i].strip(), i))
    i += 1
print('piezas:', [b[0] for b in blocks])

out = {}
outdir = r'C:\Users\jaime\OneDrive\Documents\deepseek-harness\default-workspace\videoexpress\automation\prompts'
for idx, (cid, where, head, start) in enumerate(blocks):
    end = blocks[idx + 1][3] if idx + 1 < len(blocks) else len(lines)
    seg = lines[start:end]
    def field(name):
        # find line equal to name, take following lines until next known field
        names = ['Ángulo', 'Descripción', 'Emoción', 'Diálogo', 'Movimiento', 'Duración']
        try:
            k = next(j for j, l in enumerate(seg) if l.strip() == name)
        except StopIteration:
            return ''
        vals = []
        for l in seg[k + 1:]:
            s = l.strip()
            if s in names or s.startswith('Proyecto sin nombre') or s.startswith('Página'):
                break
            vals.append(s)
        return ' '.join(x for x in vals if x).strip()
    mov = field('Movimiento')
    mov = re.sub(r'\s+', ' ', mov).strip()
    dur = field('Duración')
    d = re.search(r'(\d+)', dur)
    dur = int(d.group(1)) if d else None
    out[cid] = dict(id=cid, where=where, angle=field('Ángulo'), description=field('Descripción'),
                    emotion=field('Emoción'), dialogue=field('Diálogo'), prompt=mov, duration=dur,
                    marks=head.split('Marcas:')[1].strip() if 'Marcas:' in head else '')
    p = os.path.join(outdir, f'PSN-{cid}-tag.txt')
    open(p, 'w', encoding='utf-8').write(f'{cid} — ' + mov + '\n')
    print(cid, '| dur', dur, '| palabras', len(mov.split()), '| empieza:', mov[:70])

json.dump(out, open(os.path.join(outdir, '..', 'estudio', 'proyecto-sin-nombre', 'piezas.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
