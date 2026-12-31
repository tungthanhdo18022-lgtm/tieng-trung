#!/usr/bin/env python3
"""Trích hình minh hoạ (Fluent Emoji flat, MIT) dùng trong web. python3 -I scripts/build-pics.py <icons.json>"""
import json, sys, pathlib, hashlib
R = pathlib.Path(__file__).resolve().parent.parent
I = json.load(open(sys.argv[1], encoding='utf8')); ic, al = I['icons'], I.get('aliases', {})
o = R / 'public/pics'; o.mkdir(parents=True, exist_ok=True); m, miss = {}, []
for l in open(R / 'content/pics.txt', encoding='utf8'):
    if not l.strip(): continue
    w, n = l.split(); k = n if n in ic else al.get(n, {}).get('parent')
    if not k: miss.append((w, n)); continue
    (o / f'{n}.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {I.get("width",32)} {I.get("height",32)}">{ic[k]["body"]}</svg>', encoding='utf8'); m[w] = n
json.dump(m, open(R / 'public/data/pics.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print(len(m), 'hình;', 'thiếu:', miss)
