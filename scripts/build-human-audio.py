#!/usr/bin/env python3
"""Gom âm người thật (hugolpz/audio-cmn, CC BY-SA 4.0): 1.600 âm tiết và từ HSK 1-3. Cắt lặng, chuẩn âm lượng, nén mp3.
python3 -I scripts/build-human-audio.py <audio-cmn/64k>"""
import sys, os, json, subprocess, pathlib
from concurrent.futures import ThreadPoolExecutor
R = pathlib.Path(__file__).resolve().parent.parent; A = pathlib.Path(sys.argv[1])
def enc(src, dst):
    if dst.exists(): return
    af = 'silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.08,areverse,loudnorm=I=-17:TP=-1.5,aresample=24000'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', str(src), '-af', af, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '32k', str(dst)], check=False)
jobs = []; syl = R / 'public/audio/syl'; w = R / 'public/audio/w'; syl.mkdir(parents=True, exist_ok=True); w.mkdir(parents=True, exist_ok=True)
for f in sorted((A / 'syllabs').glob('cmn-*.mp3')):
    n = f.stem[4:]
    if n[0] != '_' : jobs.append((f, syl / (n + '.mp3')))
have, miss = {}, []
for x in json.load(open(R / 'public/data/words.json', encoding='utf8')):
    f = A / 'hsk' / f"cmn-{x['zh']}.mp3"
    k = x['p'].lower().replace('.', '-')
    if f.exists() and x['id'] == x['zh']: jobs.append((f, w / (k + '_' + '-'.join(format(ord(c), 'x') for c in x['zh']) + '.mp3')))
    else: miss.append(x['id'])
with ThreadPoolExecutor(2) as P: list(P.map(lambda j: enc(*j), jobs))
print(len(jobs), 'tệp; từ chưa có người đọc:', len(miss), ' '.join(miss))
