// Tách pinyin có dấu thành từng âm tiết dạng số: "nǚ'ér" -> ["nv3","er2"]
const MARK = { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 };
const INI = ['zh', 'ch', 'sh', 'b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'r', 'z', 'c', 's', 'y', 'w', ''];
const RAW = {
  '': 'a o e ai ei ao ou an en ang eng er',
  b: 'a o ai ei ao an en ang eng i ie iao ian in ing u', p: 'a o ai ei ao ou an en ang eng i ie iao ian in ing u',
  m: 'a o e ai ei ao ou an en ang eng i ie iao iu ian in ing u', f: 'a o ei ou an en ang eng u',
  d: 'a e ai ei ao ou an en ang eng ong i ia ie iao iu ian ing u uo ui uan un', t: 'a e ai ao ou an ang eng ong i ie iao ian ing u uo ui uan un',
  n: 'a e ai ei ao ou an en ang eng ong i ie iao iu ian in iang ing u uo uan v ve', l: 'a e ai ei ao ou an ang eng ong i ia ie iao iu ian in iang ing u uo uan un v ve',
  g: 'a e ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang', k: 'a e ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang',
  h: 'a e ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang',
  j: 'i ia ie iao iu ian in iang ing iong u ue uan un', q: 'i ia ie iao iu ian in iang ing iong u ue uan un', x: 'i ia ie iao iu ian in iang ing iong u ue uan un',
  zh: 'a e i ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang', ch: 'a e i ai ao ou an en ang eng ong u ua uo uai ui uan un uang',
  sh: 'a e i ai ei ao ou an en ang eng u ua uo uai ui uan un uang', r: 'e i ao ou an en ang eng ong u ua uo ui uan un',
  z: 'a e i ai ei ao ou an en ang eng ong u uo ui uan un', c: 'a e i ai ao ou an en ang eng ong u uo ui uan un', s: 'a e i ai ao ou an en ang eng ong u uo ui uan un',
  y: 'a e ao ou an ang i in ing ong u ue uan un', w: 'a o ai ei an en ang eng u',
};
export const SYLLABLES = new Set(Object.entries(RAW).flatMap(([i, f]) => f.split(' ').map((x) => i + x)));

export function numeric(py, hanziCount) {
  // chuỗi chữ cái kèm thanh theo vị trí
  const L = [];
  for (const c of py.normalize('NFD')) {
    if (MARK[c]) L.at(-1).t = MARK[c];
    else if (c === '\u0308') L.at(-1).c = 'v';
    else if (/[a-z]/i.test(c)) L.push({ c: c.toLowerCase(), t: 0 });
    else L.push({ c: '|', t: 0 });
  }
  const best = [];
  const rec = (i, out) => {
    while (i < L.length && L[i].c === '|') i++;
    if (i >= L.length) { best.push(out); return; }
    for (let n = Math.min(7, L.length - i); n > 0; n--) {
      const seg = L.slice(i, i + n);
      let s = seg.map((x) => x.c).join('');
      const tones = seg.filter((x) => x.t).map((x) => x.t);
      if (tones.length > 1 || s.includes('|')) continue;
      let ok = SYLLABLES.has(s);
      if (!ok && s.endsWith('r') && SYLLABLES.has(s.slice(0, -1))) ok = true; // âm uốn lưỡi (儿化)
      if (ok) rec(i + n, [...out, s + (tones[0] || 5)]);
    }
  };
  rec(0, []);
  const want = hanziCount;
  const score = (o) => {
    const erhua = o.filter((s) => /[^e]r\d$/.test(s) || /^(?!er).+er\d$/.test(s)).length;
    return Math.abs(o.length + erhua - want) * 10 + o.filter((s) => s.endsWith('5')).length + (o.some((s) => /^[aoe]/.test(s) && !/^er\d$/.test(s)) ? 0.5 : 0);
  };
  best.sort((a, b) => score(a) - score(b));
  return best[0] || null;
}

const V = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', v: 'ǖǘǚǜ' };
/** "hao3" -> "hǎo" */
export function mark(syl) {
  const t = +syl.at(-1); const b = syl.slice(0, -1);
  if (t < 1 || t > 4) return b.replace('v', 'ü');
  let i = b.search(/[ae]/); if (i < 0) i = b.indexOf('ou'); if (i < 0) { for (let k = b.length - 1; k >= 0; k--) if ('iouv'.includes(b[k])) { i = k; break; } }
  return (b.slice(0, i) + V[b[i]][t - 1] + b.slice(i + 1)).replace('v', 'ü');
}
