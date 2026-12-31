#!/usr/bin/env python3
"""Tạo data/chars.tsv: chữ, pinyin, Hán Việt, bộ, cấu tạo, loại (p hình thanh, i hội ý, g tượng hình), phần nghĩa, phần âm.
Dùng: python3 -I scripts/prepare_chars.py <makemeahanzi/dictionary.txt> <hanviet.csv>"""
import json, sys, csv, collections, pathlib, unicodedata
R = pathlib.Path(__file__).resolve().parent.parent
D = {}
for l in open(sys.argv[1], encoding='utf8'):
    j = json.loads(l); D[j['character']] = j
hv = collections.defaultdict(collections.Counter); order = []
for l in open(R / 'data/dict.tsv', encoding='utf8'):
    f = l.rstrip('\n').split('\t'); w = [c for c in f[0] if '\u4e00' <= c <= '\u9fff']; h = f[5].split()
    for i, c in enumerate(w):
        if c not in hv: order.append(c); hv[c]
        if len(h) == len(w): hv[c][h[i]] += 1
        if len(w) == 1 and h: hv[c][h[0]] += 5
out = []
for c in order:
    d = D.get(c, {}); e = d.get('etymology') or {}
    t = {'pictophonetic': 'p', 'ideographic': 'i', 'pictographic': 'g'}.get(e.get('type'), '')
    ph = e.get('phonetic', '') if t == 'p' else ''
    out.append([c, ','.join(d.get('pinyin', [])[:2]), hv[c].most_common(1)[0][0] if hv[c] else '', d.get('radical', ''), d.get('decomposition', '').replace('？', ''), t, e.get('semantic', '') if t == 'p' else '', ph, (D.get(ph, {}).get('pinyin') or [''])[0]])
open(R / 'data/chars.tsv', 'w', encoding='utf8').write('\n'.join('\t'.join(r) for r in out) + '\n')
print(len(out), 'chữ', sum(1 for r in out if not r[2]), 'thiếu Hán Việt')
