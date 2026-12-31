#!/usr/bin/env python3
"""Cắt phông LXGW WenKai GB (OFL 1.1) còn đúng các chữ web cần. python3 -I scripts/build-fonts.py <LXGWWenKaiGB-Medium.ttf>"""
import sys, json, pathlib, subprocess, glob
R = pathlib.Path(__file__).resolve().parent.parent; o = R / 'src/fonts'; o.mkdir(exist_ok=True)
cjk = lambda s: {c for c in s if ord(c) >= 0x2E80 and ord(c) < 0x30000}
core = set('，。！？、：；“”…（）《》·—')
for f in glob.glob(str(R / 'content/**/*.txt'), recursive=True):
    if not f.endswith(('radicals.txt',)): core |= cjk(open(f, encoding='utf8').read())
for f in glob.glob(str(R / 'src/**/*.ts*'), recursive=True): core |= cjk(open(f, encoding='utf8').read())
rad = cjk(open(R / 'content/radicals.txt', encoding='utf8').read())
allc = set(rad)
for f in ('data/dict.tsv', 'data/chars.tsv'): allc |= cjk(open(R / f, encoding='utf8').read())
def sub(chars, name):
    t = pathlib.Path('/tmp') / (name + '.txt'); t.write_text(''.join(sorted(chars)), encoding='utf8')
    subprocess.run([sys.executable, '-m', 'fontTools.subset', sys.argv[1], f'--text-file={t}', f'--output-file={o / name}.woff2', '--flavor=woff2', '--layout-features=', '--no-hinting', '--desubroutinize'], check=True); t.unlink()
    print(name, len(chars), 'chữ', (o / f'{name}.woff2').stat().st_size // 1024, 'KB')
sub(core, 'kai-core'); sub(allc - core, 'kai-more')
