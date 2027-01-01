// Biên dịch nội dung bài học (content/*.txt) + từ điển (data/*.tsv) -> public/data/*.json
import fs from 'node:fs';
import path from 'node:path';
import { numeric, mark, SYLLABLES } from './pinyin.mjs';
import { audioKey, decode, plain, surface } from './shared.mjs';

const root = path.resolve(import.meta.dirname, '..');
const rd = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const errors = [], warns = [];
const HAN = /[\u3400-\u9fff]/;
const nHan = (s) => [...s].filter((c) => HAN.test(c)).length;

// ---------- từ điển ----------
const official = new Map(); const bySurf = new Map();
for (const l of rd('data/dict.tsv').split('\n')) {
  if (!l) continue;
  const [raw, py, pos, lv, trad, hv, vi] = l.split('\t');
  const zh = raw.replace(/\d+$/, '').replace(/[（(].*?[)）]/g, '');
  const p = capital(py, numeric(py, nHan(zh)) || (zh === '嗯' ? ['en5'] : null));
  if (!p) { errors.push(`không tách được pinyin: ${raw} ${py}`); continue; }
  const e = { raw, zh, p, py, pos, lv: parseInt(lv), trad: trad || '', hv: hv || '', dvi: vi || '' };
  if (official.has(raw)) { if (official.get(raw).py !== py) (e.alt = true); }
  const k = official.has(raw) ? raw + '{' + py + '}' : raw;
  e.id = k; official.set(k, e);
  if (!bySurf.has(zh)) bySurf.set(zh, []);
  bySurf.get(zh).push(e);
}
function capital(py, p) { if (p && /^[A-ZĀÁǍÀĒÉĚÈŌÓǑÒ]/.test(py)) p = [p[0][0].toUpperCase() + p[0].slice(1), ...p.slice(1)]; return p; }
const extra = new Map();
for (const l of rd('content/lexicon.txt').split('\n')) {
  if (!l.trim() || l[0] === '#') continue;
  const [zh, py, vi] = l.split('|').map((s) => s.trim());
  const p = numeric(py, nHan(zh)); if (!p) errors.push('lexicon ' + l);
  const words = py.split(' ').map((w) => /^\p{Lu}/u.test(w)); let caps = p;
  if (words[0]) { caps = [...p]; let i = 0; for (const w of py.split(' ')) { if (/^\p{Lu}/u.test(w)) caps[i] = caps[i][0].toUpperCase() + caps[i].slice(1); i += (w.normalize('NFD').match(/[\u0300\u0301\u0304\u030c]/g) || [1]).length; } }
  extra.set(zh, { zh, p: caps, vi });
}
const NUM = { 零: 'ling2', 〇: 'ling2', 一: 'yi1', 二: 'er4', 三: 'san1', 四: 'si4', 五: 'wu3', 六: 'liu4', 七: 'qi1', 八: 'ba1', 九: 'jiu3', 十: 'shi2', 百: 'bai3', 千: 'qian1', 万: 'wan4', 两: 'liang3' };
const POLY = { 还: 'hai2', 长: 'chang2', 得: 'de5', 地: 'de5', 着: 'zhe5', 了: 'le5', 为: 'wei4', 都: 'dou1', 行: 'xing2', 好: 'hao3', 教: 'jiao1', 中: 'zhong1', 背: 'bei4', 种: 'zhong3', 分: 'fen1', 只: 'zhi3', 过: 'guo4', 空: 'kong1', 当: 'dang1', 少: 'shao3', 干: 'gan4', 便: 'bian4', 数: 'shu4', 发: 'fa1', 更: 'geng4', 倒: 'dao4', 假: 'jia3', 相: 'xiang1', 重: 'zhong4', 大: 'da4', 差: 'cha4', 角: 'jiao3', 转: 'zhuan3', 间: 'jian1', 正: 'zheng4', 把: 'ba3', 会: 'hui4', 和: 'he2', 说: 'shuo1', 看: 'kan4', 有: 'you3', 没: 'mei2', 弹: 'tan2', 几: 'ji3', 杯: 'bei1', 应: 'ying1' };
const CLS = new Set('个本杯口件只条位次天年岁块家张点分月号些种间站遍双瓶课元层'.split(''));

const lessonOf = new Map(); // raw -> thứ tự bài
function resolve(tok, prev, next, where) {
  const m = tok.match(/^(.+?)\{(.+)\}$/);
  if (m) { const p = numeric(m[2], nHan(m[1])); if (!p) errors.push(`${where}: pinyin ${tok}`); return [{ t: m[1], p: p || ['?'], e: (bySurf.get(m[1]) || []).find((e) => e.p.join() === (p || []).join()) }]; }
  if (!HAN.test(tok)) return [{ t: tok, p: [] }];
  if (tok === '只') { const num = prev && (/^[一二两三四五六七八九十几这那每]/.test(prev)); return [{ t: tok, p: [num ? 'zhi1' : 'zhi3'], e: pick(tok, num ? 'zhi1' : 'zhi3') }]; }
  if (POLY[tok]) return [{ t: tok, p: [POLY[tok]], e: pick(tok, POLY[tok]) }];
  const c = bySurf.get(tok);
  if (c) { const best = [...c].sort((a, b) => a.lv - b.lv)[0]; return [{ t: tok, p: best.p, e: best }]; }
  const x = extra.get(tok); if (x) return [{ t: tok, p: x.p, x }];
  if ([...tok].every((ch) => NUM[ch])) return [{ t: tok, p: [...tok].map((ch, i, a) => (ch === '十' && i > 0 && i < a.length - 1 ? 'shi2' : NUM[ch])), n: 1 }];
  const ch = [...tok];
  if (ch.length === 2 && ch[0] === ch[1] && bySurf.has(ch[0])) { const r = resolve(ch[0], prev, null, where)[0]; return [{ t: tok, p: [r.p[0], r.p[0].slice(0, -1) + '5'], e: r.e }]; }
  if (ch.length === 4 && ch[0] + ch[1] === ch[2] + ch[3]) { const r = resolve(ch[0] + ch[1], prev, null, where)[0]; return [{ t: tok, p: [...r.p, ...r.p], e: r.e }]; }
  // tách theo từ dài nhất
  const out = []; let i = 0;
  while (i < ch.length) {
    let n = Math.min(4, ch.length - i);
    for (; n > 0; n--) { const s = ch.slice(i, i + n).join(''); if (n < ch.length && (bySurf.has(s) || extra.has(s) || [...s].every((q) => NUM[q]))) break; }
    if (!n) { errors.push(`${where}: không biết từ "${tok}"`); return [{ t: tok, p: ch.map(() => '?') }]; }
    out.push(...resolve(ch.slice(i, i + n).join(''), out.at(-1)?.t || prev, ch.slice(i + n).join('') || next, where)); i += n;
  }
  return out;
}
function pick(zh, p) { const c = (bySurf.get(zh) || []); return c.find((e) => e.p.join('.') === p) || c.sort((a, b) => a.lv - b.lv)[0]; }

const usage = { early: 0, over: new Map() };
/** câu đã tách từ -> chuỗi mã hoá có pinyin (đã áp dụng biến điệu của 不 và 一) */
function sent(src, where, ctx) {
  const raw = src.trim().split(/\s+/).filter(Boolean);
  const T = [];
  raw.forEach((tok, i) => { T.push(...resolve(tok, raw[i - 1], raw[i + 1], where)); });
  const nextTone = (i) => { for (let k = i + 1; k < T.length; k++) { if (T[k].p.length) return +T[k].p[0].at(-1); return 0; } return 0; };
  T.forEach((k, i) => {
    if (k.t === '不') { const nt = nextTone(i); k.p = [nt === 4 ? 'bu2' : 'bu4']; const a = T[i - 1], b = T[i + 1]; if (a && b && a.t === b.t && a.p.length) k.p = ['bu5']; }
    if (k.t === '一' && !(T[i - 1] && (T[i - 1].t === '第' || T[i - 1].t === '星期' || T[i - 1].t === '周' || (T[i-1].n))) && !(T[i + 1] && '月号日楼年级'.includes(T[i + 1].t) && T[i + 1].t !== '年')) {
      const nt = nextTone(i); if (nt) { k.p = [nt === 4 || (T[i + 1]?.t === '个') ? 'yi2' : 'yi4']; }
      const a = T[i - 1], b = T[i + 1]; if (a && b && a.t === b.t && a.p.length) k.p = ['yi5'];
    }
    if ((k.t === '这个' || k.t === '那个' || k.t === '哪个') && k.p[1]) k.p = [k.p[0], 'ge5'];
    if (k.t === '个' && T[i - 1]) k.p = ['ge5'];
    if (ctx && k.e) {
      const lv = k.e.lv, at = lessonOf.get(k.e.id) ?? lessonOf.get(k.e.raw);
      if (lv > ctx.lv) { const a = usage.over.get(k.t) || []; a.push(where); usage.over.set(k.t, a); }
      else if (at != null && at > ctx.no) usage.early++;
    }
  });
  T.forEach((k) => { for (const s of k.p) if (s === '?' || !/^[A-Za-z]+[1-5]$/.test(s)) errors.push(`${where}: pinyin hỏng ${k.t} ${s}`); });
  return T.map((k) => (k.p.length ? `${k.t}|${k.p.join('.')}` : k.t)).join(' ');
}

// ---------- bài học ----------
const split = (l) => l.split('|').map((s) => s.trim());
function findWord(spec, where, lv) {
  const m = spec.match(/^(.+?)\{(.+)\}$/); const name = m ? m[1] : spec;
  const c = [...official.values()].filter((e) => (e.raw === name || (!/\d$/.test(name) && e.zh === name)) && (!m || e.py === m[2]));
  const inLv = c.filter((e) => e.lv === lv);
  if (!inLv.length) { errors.push(`${where}: "${spec}" không có trong HSK${lv}${c.length ? ' (cấp ' + c.map((e) => e.lv) + ')' : ''}`); return c[0]; }
  if (inLv.length > 1) { const free = inLv.filter((e) => !lessonOf.has(e.id)); if (m || free.length === inLv.length) warns.push(`${where}: "${spec}" có ${inLv.length} mục: ${inLv.map((e) => e.id + ' ' + e.py)}`); return free[0] || inLv[0]; }
  return inLv[0];
}
const rawLessons = [];
for (const lv of [1, 2]) for (const f of fs.readdirSync(path.join(root, `content/hsk${lv}`)).sort()) {
  const no = +f.slice(0, 2); const L = { id: `h${lv}-${f.slice(0, 2)}`, lv, no, sec: {}, goals: [] }; let sec = null;
  for (const line of rd(`content/hsk${lv}/${f}`).split('\n')) {
    if (!line.trim()) continue;
    if (line.startsWith('# ')) { [L.title, L.zh, L.sub] = split(line.slice(2)); continue; }
    if (line.startsWith('goal:')) { L.goals.push(line.slice(5).trim()); continue; }
    const m = line.match(/^\[(\w+)\]\s*(.*)$/);
    if (m) { sec = m[1]; L.sec[sec] = m[2] ? [m[2]] : []; continue; }
    L.sec[sec].push(line);
  }
  rawLessons.push(L);
}
const packs = []; for (const f of ['a', 'b', 'c']) for (const line of rd(`content/hsk3/${f}.txt`).split('\n')) {
  if (!line.trim()) continue;
  if (line.startsWith('# ')) packs.push({ title: line.slice(2).trim(), rows: [] }); else packs.at(-1).rows.push(line);
}
const order = (lv, no) => lv * 100 + no;
// lượt 1: gán từ vào bài
for (const L of rawLessons) L.words = L.sec.words.map((l) => { const [w, vi, zh, tr, tip] = split(l); const e = findWord(w, L.id, L.lv); if (e) { if (lessonOf.has(e.id)) errors.push(`${L.id}: trùng từ ${w}`); lessonOf.set(e.id, order(L.lv, L.no)); } return { e, vi, zh, tr, tip }; });
packs.forEach((P, i) => { P.no = i + 1; P.id = 'h3-' + String(i + 1).padStart(2, '0'); P.words = P.rows.map((l) => { const [w, vi, zh, tr, tip] = split(l); const e = findWord(w, P.id, 3); if (e) { if (lessonOf.has(e.id)) errors.push(`${P.id}: trùng từ ${w}`); lessonOf.set(e.id, order(3, P.no)); } return { e, vi, zh, tr, tip }; }); });
for (const e of official.values()) if (e.lv <= 3 && !lessonOf.has(e.id)) errors.push(`HSK${e.lv}: thiếu từ ${e.id} ${e.py}`);

// lượt 2: hướng dẫn chi tiết
const guides = {};
for (const lv of [1, 2]) {
  let G = null, cur = null;
  for (const line of rd(`content/guide/hsk${lv}.txt`).split('\n')) {
    if (!line.trim()) continue; const c = line[0], rest = line.slice(1).trim();
    if (c === '@') { G = guides[`h${lv}-${rest.padStart(2, '0')}`] = { vocab: [], g: {} }; cur = null; }
    else if (c === '~') { const [t, d] = split(rest); G.vocab.push({ t, d, ex: [] }); }
    else if (c === '+') { G.vocab.at(-1).ex.push(split(rest)); }
    else if (c === '#') { cur = G.g[+rest] = { blocks: [], forms: null, drills: [] }; }
    else if (c === 'b') cur.blocks = split(rest);
    else if (c === 'f') cur.forms = split(rest);
    else if (c === 'd') cur.drills.push(rest.split(' = ').map((s) => s.trim()));
    else errors.push(`guide h${lv}: ${line}`);
  }
}
const clips = new Map();
const clip = (enc, role) => { const { key, role: r } = audioKey(plain(enc), role); if (!clips.has(key)) clips.set(key, { key, role: r, zh: plain(enc), enc }); return enc; };
const words = [];
function outWord(w, L, id) {
  if (!w.e) return null; const e = w.e; const ctx = { lv: L.lv, no: order(L.lv, L.no) };
  if (!w.vi || !w.zh || !w.tr) { errors.push(`${id}: từ ${e.raw} thiếu cột`); return e.id; }
  const zh = clip(sent(w.zh, `${id} ${e.raw}`, ctx));
  if (!plain(zh).includes(e.zh.replace(/儿$/, '')) ) warns.push(`${id}: câu của ${e.raw} không chứa từ: ${plain(zh)}`);
  words.push({ id: e.id, zh: e.zh, p: e.p.join('.'), pos: e.pos, lv: e.lv, l: id, vi: w.vi, hv: e.hv || undefined, tr: e.trad || undefined, ex: zh, ev: w.tr, tip: w.tip || undefined });
  return e.id;
}
const lessons = rawLessons.map((L) => {
  const ctx = { lv: L.lv, no: order(L.lv, L.no) }, id = L.id, G = guides[id]; const S = (s, w, role) => clip(sent(s, `${id} ${w}`, ctx), role);
  if (!G) errors.push(`${id}: thiếu hướng dẫn`);
  const out = { id, lv: L.lv, no: L.no, title: L.title, zh: L.zh, sub: L.sub, goals: L.goals };
  out.words = L.words.map((w) => outWord(w, L, id)).filter(Boolean);
  out.guide = (G?.vocab || []).map((v) => ({ t: v.t, d: v.d, ex: v.ex.map(([z, vi]) => [S(z, 'guide'), vi]) }));
  const [scene, ...lines] = L.sec.dialogue; out.scene = scene;
  out.dialogue = lines.map((l) => { const [r, z, vi] = split(l); if (!vi) errors.push(`${id}: hội thoại ${l}`); return [r, S(z, 'dialogue', r), vi]; });
  out.questions = (L.sec.questions || []).map((l) => { const [q, ...a] = split(l); if (a.length < 2) errors.push(`${id}: câu hỏi ${l}`); return { q, a }; });
  out.grammar = []; for (const l of L.sec.grammar) {
    if (l.startsWith('## ')) { const [t, f] = split(l.slice(3)); out.grammar.push({ t, f, d: '', ex: [], bad: [] }); continue; }
    const g = out.grammar.at(-1);
    if (l[0] === '+') { const [z, vi] = split(l.slice(1)); g.ex.push([S(z, 'grammar'), vi]); }
    else if (l[0] === '!') { const [b, ok, why] = l.slice(1).split(' > ').map((s) => s.trim()); if (!why) errors.push(`${id}: dòng sai ${l}`); g.bad.push([b.replace(/ (?=[^(]*$)/g, '').replace(/\s+(?=[\u3400-\u9fff，。？！])/g, ''), clip(sent(ok, `${id} fix`, ctx)), why]); }
    else g.d += (g.d ? '\n' : '') + l.trim();
  }
  out.grammar.forEach((g, i) => { const x = G?.g[i + 1]; if (!x) { errors.push(`${id}: thiếu khối ngữ pháp ${i + 1}`); return; }
    g.blocks = x.blocks.map((b) => { const [r, z, v] = b.split(':').map((s) => s.trim()); return [r, HAN.test(z) ? sent(z, `${id} block`, ctx) : z, v]; });
    g.forms = (x.forms || []).map((f) => (f === '-' ? null : f.split(' = ').map((s) => s.trim()))).map((f) => f && [S(f[0], 'form'), f[1]]);
    g.drills = x.drills.map(([vi, z, h]) => { if (!h) errors.push(`${id}: drill ${vi}`); return { vi, zh: S(z, 'drill'), h }; }); });
  if (G && Object.keys(G.g).length !== out.grammar.length) errors.push(`${id}: số điểm ngữ pháp ${out.grammar.length} ≠ hướng dẫn ${Object.keys(G.g).length}`);
  out.quiz = L.sec.quiz.map((l) => { const [q, o, vi, why] = split(l); const opts = o.split(' ; ').map((s) => s.trim()); if (!why || opts.length < 3) errors.push(`${id}: quiz ${l}`);
    if (!q.includes('___')) errors.push(`${id}: quiz không có ___ : ${q}`); const full = S(q.replace('___', opts[0]), 'quiz'); const [a, b] = q.split('___'); return { a: a.trim() ? sent(a, id) : '', b: b.trim() ? sent(b, id) : '', full, o: opts.map((x) => x.replace(/\s/g, '').replace(/\{.*?\}/g, '')), vi, why }; });
  out.chars = L.sec.chars.map((l) => { const [c, h] = split(l); if ([...c].length !== 1 || !h) errors.push(`${id}: chars ${l}`); return [c, h]; });
  out.note = (L.sec.note || []).join('\n');
  return out;
});
const outPacks = packs.map((P) => ({ id: P.id, lv: 3, no: P.no, title: P.title, words: P.words.map((w) => outWord(w, { lv: 3, no: P.no }, P.id)).filter(Boolean) }));


// ---------- ngân hàng đề thi ----------
const exam = {};
for (const lv of [1, 2]) {
  const X = exam['h' + lv] = { qa: [], pic: [], read: [], dq: [] }; let sec = null; const ctx = { lv, no: order(lv, 99) };
  for (const line of rd(`content/exam/hsk${lv}.txt`).split('\n')) {
    if (!line.trim()) continue; const m = line.match(/^\[(\w+)\]$/); if (m) { sec = m[1]; continue; } const id = `đề h${lv} ${sec}`;
    if (sec === 'pic') { const [talk, tail] = line.split(' = '); const [w, vi] = split(tail); const say = talk.split(' / ').map((p) => { const [r, z] = split(p); return [r, clip(sent(z, id, ctx), r)]; }); if (!official.has(w)) errors.push(`${id}: ${w}`); X.pic.push({ say, w, vi }); }
    else if (sec === 'dq') { const [talk, tail] = line.split(' / '); const [r1, z1] = split(talk); const c = split(tail); if (c.length !== 7) errors.push(`${id}: ${line}`); X.dq.push({ say: [[r1, clip(sent(z1, id, ctx), r1)], [c[0], clip(sent(c[1], id, ctx), c[0])]], q: clip(sent(c[2], id, ctx), 'A'), o: c.slice(3, 6).map((z) => sent(z, id, ctx)), vi: c[6] }); }
    else { const c = split(line); if (c.length !== 6) errors.push(`${id}: ${line}`);
      if (sec === 'qa') X.qa.push({ q: clip(sent(c[0], id, ctx), 'M'), o: c.slice(1, 4).map((z) => sent(z, id, ctx)), vi: c[4], av: c[5] });
      else X.read.push({ x: clip(sent(c[0], id, ctx), 'L'), q: clip(sent(c[1], id, ctx), 'M'), o: c.slice(2, 5).map((z) => sent(z, id, ctx)), vi: c[5] }); }
  }
}


// ---------- phần vận dụng: tự trả lời, đóng vai, thư viện đọc, góc Việt–Trung ----------
const lines = (f) => rd(f).split('\n').filter((l) => l.trim() && l[0] !== '#');
const ctxOf = (id) => ({ lv: +id[1], no: order(+id[1], +id.slice(3)) });
const checkNew = new Map(); // từ dùng trước khi dạy trong phần vận dụng
function senN(z, id, where, role) { const ctx = ctxOf(id); const enc = clip(sent(z, where, ctx), role);
  for (const k of decode(enc)) { if (!k.p.length) continue; const c = bySurf.get(k.t); if (!c) continue; const at = Math.min(...c.map((e) => lessonOf.get(e.id) ?? 9999)); if (at > ctx.no) checkNew.set(`${where}: ${k.t}`, at); } return enc; }
const ideas = (s) => s.split(';').map((g) => g.split('/').map((x) => x.trim()).filter(Boolean)).filter((g) => g.length);
const okIdeas = (id, zh, need) => { const t = plain(zh).replace(/[^\u3400-\u9fff]/g, ''); for (const g of need) if (!g.some((x) => t.includes(x))) errors.push(`${id}: câu mẫu "${t}" không chứa ý ${g.join('/')}`); };
const free = lines('content/free.txt').map((l, i, a) => { const c = split(l); if (c.length !== 7) errors.push(`free: ${c.length} cột: ${l}`); const [L, q, h, z, vi, ck, need] = c; const n = a.slice(0, i).filter((x) => split(x)[0] === L).length + 1; const id = `${L}~${n}`; const zh = senN(z, L, 'free ' + id); const nd = ideas(need); okIdeas(id, zh, nd); return { id, l: L, q, h, zh, vi, ck, need: nd }; });
for (const L of lessons) if (free.filter((f) => f.l === L.id).length < 2) errors.push(`${L.id}: thiếu bài tự trả lời`);
const scenes = []; for (const l of lines('content/scenes.txt')) {
  if (l[0] === '@') { const [id, L, t, ctx, ev] = split(l.slice(1)); scenes.push({ id, l: L, t, ctx, ev, turns: [] }); continue; }
  const S = scenes.at(-1); if (l[0] === '>') { const [q, z, vi, need, h] = split(l.slice(1)); if (!h) errors.push(`${S.id}: ${l}`); const zh = senN(z, S.l, S.id); const nd = ideas(need); okIdeas(S.id, zh, nd); Object.assign(S.turns.at(-1), { q, zh, vi, need: nd, h }); }
  else { const [r, z, vi] = split(l); S.turns.push({ r, say: senN(z, S.l, S.id, r), sv: vi }); }
}
for (let i = 1; i <= 15; i++) { const k = 'NV' + String(i).padStart(2, '0'); const x = scenes.find((s) => s.id === k); if (!x) errors.push('thiếu nhiệm vụ ' + k); else if (x.turns.some((t) => !t.zh)) errors.push(k + ': lượt thiếu câu trả lời'); }
const reads = []; for (const l of lines('content/read.txt')) {
  if (l[0] === '@') { const [L, k, t] = split(l.slice(1)); reads.push({ id: 'r' + (reads.length + 1), l: L, k, t, lines: [], qs: [] }); continue; }
  const R = reads.at(-1); if (l[0] === '=') { const [z, vi] = split(l.slice(1)); R.lines.push([senN(z, R.l, `đọc ${R.t}`), vi]); } else { const c = split(l.slice(1)); if (c.length !== 5) errors.push(`đọc ${R.t}: ${l}`); R.qs.push({ q: c[0], a: c.slice(1, 4), why: c[4] }); }
}
const corner = []; for (const l of lines('content/viettrung.txt')) {
  if (l[0] === '@') { const c = split(l.slice(1)); if (c.length !== 6) errors.push('góc Việt–Trung: ' + l); const [g, t, sign, fix, test, go] = c; corner.push({ g, t, sign, fix, test, go, ex: [] }); } else { const [z, vi] = split(l.slice(1)); corner.at(-1).ex.push([clip(sent(z, 'góc VT ' + corner.at(-1).t, { lv: 2, no: 999 })), vi]); }
}
// ---------- nghe & nói theo cụm, nghe rồi xác nhận ----------
const lab = [], topics = []; const WL = { lv: 2, no: order(2, 99) };
const late = (encs) => { const at = Math.max(101, ...encs.flatMap((e) => decode(e)).filter((k) => k.p.length).map((k) => { const c = bySurf.get(k.t); return c ? Math.min(...c.map((e) => lessonOf.get(e.id) ?? 101)) : 101; })); return `h${Math.floor(at / 100)}-${String(at % 100).padStart(2, '0')}`; };
/** cắt câu đã mã hoá theo các cụm trong nguồn; mỗi cụm có tệp đọc riêng, thêm các đoạn đuôi để ghép câu từ cuối */
function units(src, where, role) { const parts = src.split('/').map((x) => x.trim()); const full = sent(parts.join(' '), where, WL); const T = full.split(' '); const u = []; let i = 0;
  for (const p of parts) { const n = nHan(p.replace(/\{.*?\}/g, '')); let c = 0; const g = []; while (i < T.length && c < n) { g.push(T[i]); c += nHan(T[i].split('|')[0]); i++; } while (i < T.length && !T[i].includes('|')) g.push(T[i++]); if (c !== n) errors.push(`${where}: cụm "${p}" cắt ngang một từ`); u.push(g.join(' ')); }
  for (let k = 0; k < u.length; k++) { clip(u[k], role); if (k) clip(u.slice(k).join(' '), role); } return [clip(full, role), u]; }
for (const l of lines('content/nghenoi.txt')) {
  const k = l[0], c = split(l.slice(1)), S = lab.at(-1), X = topics.at(-1), w = X ? X.id : S ? S.id : 'nghenoi'; const E = (z, role = 'L') => clip(sent(z, w, WL), role); const need = (z, s) => { const nd = ideas(s); okIdeas(w, z, nd); return nd; }; const col = (n) => { if (c.length !== n) errors.push(`${w}: cần ${n} cột: ${l}`); };
  if (k === '@') { col(5); lab.push({ id: 'NG' + c[0].padStart(2, '0'), n: +c[0], l: '', t: c[1], ask: c[2], hint: c[3], tip: c[4], f: [] }); }
  else if ('ABC'.includes(k)) { const d = split(l).slice(1); if (d.length !== 4) errors.push(`${w}: ${l}`); const [s, u] = units(d[0], w, 'L'); clip(s, 'M'); if (!u[+d[2]]) errors.push(`${w}: không có cụm ${d[2]}`); S.f.push({ s, u, vi: d[1], t: +d[2], o: d[3] }); }
  else if (k === 'D') { const d = split(l).slice(1); if (d.length !== 4) errors.push(`${w}: ${l}`); const zh = E(d[1]); S.swap = { q: d[0], zh, vi: d[2], need: need(zh, d[3]) }; }
  else if (k === '?') { col(2); S.cue = [E(c[0], 'M'), c[1]]; }
  else if (k === '>') { col(5); const zh = E(c[1]); S.role = { q: c[0], zh, vi: c[2], need: need(zh, c[3]), ck: c[4] }; }
  else if (k === '%') { col(5); topics.push({ id: c[0], l: '', t: c[1], q: c[2], kind: c[3], ans: c[4], facts: [], say: [] }); }
  else if (k === '"') { col(2); X.zh = E(c[0]); X.vi = c[1]; }
  else if (k === '=') { col(2); X.alt = [E(c[0]), c[1]]; }
  else if (k === '*') { const [a, b] = l.slice(1).split(' : ').map((x) => x.trim()); X.facts.push([a, b.split('/')]); if (!b.split('/').some((v) => plain(X.zh).includes(v) || plain(X.alt[0]).includes(v))) errors.push(`${w}: ý ${a} không có trong câu`); }
  else if (k === '~') { col(10); const [zh, u] = units(c[0], w, 'L'); X.noisy = { u, at: +c[1], zh, q: E(c[2], 'M'), qv: c[3], key: c[4].split('/'), val: c[5], yes: [E(c[6]), c[7]], fix: [E(c[8]), c[9]] }; if (plain(u[+c[1]]).replace(/[^\u3400-\u9fff]/g, '') !== c[5]) errors.push(`${w}: cụm bị ồn không phải ${c[5]}`); }
  else if (k === '+') { col(6); const r = E(c[3]); X.say.push({ zh: E(c[0], 'M'), vi: c[1], note: c[2], r, rv: c[4], need: need(r, c[5]) }); }
  else errors.push('nghenoi: ' + l);
}
for (const x of lab) { if (x.f.length !== 3 || !x.swap || !x.cue || !x.role) errors.push(`${x.id}: thiếu phần`); if (new Set(x.f.map((f) => f.o)).size !== 3) errors.push(`${x.id}: ba ý trùng nhau`); x.l = late([...x.f.slice(0, 2).map((f) => f.s), x.cue[0], x.role.zh]); }
for (const x of topics) { if (x.facts.length !== 3 || x.say.length !== 3 || !x.noisy) errors.push(`${x.id}: thiếu phần`); x.l = late([x.zh]); }
if (lab.length !== 15 || topics.length !== 5) errors.push(`nghe & nói: ${lab.length} tình huống, ${topics.length} đoạn xác nhận`);
// ---------- đối chiếu chuẩn HSK 1: nhiệm vụ, chủ đề, ngữ pháp, từ đều phải có bài dạy ----------
const std = JSON.parse(rd('content/chuan.json')); const has = new Set(lessons.map((l) => l.id));
for (const t of std.tasks) { if (!t.l.length || t.l.some((x) => !has.has(x))) errors.push(`chuẩn ${t.id}: chưa có bài dạy`); if (!scenes.some((x) => x.id === t.id)) errors.push(`chuẩn ${t.id}: chưa có bài đóng vai`); }
for (const t of std.topics) if (!t.nv.length || t.nv.some((x) => !std.tasks.some((y) => y.id === x))) errors.push(`chuẩn chủ đề ${t.t}: chưa gắn nhiệm vụ`);
for (const g of std.grammar) if (!has.has(g.l)) errors.push(`chuẩn ${g.id} ${g.t}: chưa có bài dạy`);
for (const lv of [1, 2, 3]) { const n = words.filter((x) => x.lv === lv).length, want = [300, 200, 500][lv - 1]; if (n !== want) errors.push(`HSK ${lv}: ${n}/${want} từ`); }
const measure = Object.fromEntries(rd('data/measure.tsv').split('\n').filter(Boolean).map((l) => { const [w, m] = l.split('\t'); return [w, m.split(' ')]; }));
const alike = lines('content/alike.txt').map((l) => l.trim().split(/\s+/));
// giọng thứ hai cho câu ví dụ HSK 1–2: cùng câu, người khác đọc
for (const w of words) if (w.lv <= 2) clip(w.ex, audioKey(plain(w.ex)).role === 'A' ? 'B' : 'A');

// ---------- chữ Hán: bộ, cấu tạo, âm Hán Việt ----------
const chars = rd('data/chars.tsv').split('\n').filter(Boolean).map((l) => l.split('\t'));
const rads = Object.fromEntries(rd('content/radicals.txt').split('\n').filter((l) => l && l[0] !== '#').map((l) => { const [r, n, v] = l.split('|'); return [r, [n, v]]; }));
// ---------- chữ viết tay bắt buộc HSK2 ----------
const HW = '爱八爸百半比边不茶打大地的点对多儿二分哥个工口国过还汉好和很后会几家间叫姐今男九可来了两六妈吗么没们名那你年七去人日三少上什生十时是书说四岁他她天同为文我五午习下小现写学要也一以有语月在长这中子女字作';
const seen = new Map(); for (const L of lessons) for (const [c] of L.chars) { if (seen.has(c)) errors.push(`${L.id}: chữ ${c} đã dạy ở ${seen.get(c)}`); else seen.set(c, L.id); }
const missHW = [...HW].filter((c) => !seen.has(c)); if (missHW.length) warns.push(`chữ viết tay HSK2 chưa có trong [chars] (${missHW.length}): ${missHW.join('')}`);

// ---------- ghi ----------
if (process.argv.includes('--write')) {
  const out = path.join(root, 'public/data'); fs.mkdirSync(out, { recursive: true });
  const w = (f, o) => { const s = JSON.stringify(o); fs.writeFileSync(path.join(out, f), s); console.log(f, (s.length / 1024).toFixed(0) + ' KB'); };
  w('words.json', words); w('course.json', { lessons, packs: outPacks, exam, hw: HW }); w('more.json', { free, scenes, reads, corner, measure, alike, lab, topics }); w('standard.json', std); w('chars.json', { chars, rads });
  for (const lv of [4, 5, 6, 7]) w(`dict${lv}.json`, [...official.values()].filter((e) => e.lv === lv).map((e) => [e.id, e.zh, e.p.join('.'), e.pos, e.trad, e.hv, e.dvi]));
  fs.writeFileSync(path.join(root, 'data/clips.json'), JSON.stringify([...clips.values()].map((c) => ({ key: c.key, role: c.role, zh: c.zh, s: c.enc.split(' ').reduce((a, x) => { const [t, p] = x.split('|'); a.push(p ? { p: p.split('.') } : { t }); return a; }, []), sur: surface(decode(c.enc)) }))));
}
console.log(`Tự trả lời: ${free.length} · Đóng vai: ${scenes.length} · Bài đọc: ${reads.length} · Góc Việt–Trung: ${corner.length} · Nghe & nói: ${lab.length} + ${topics.length} · Lượng từ: ${Object.keys(measure).length}`);
console.log(`Từ: ${words.length} · Bài: ${lessons.length} · Chủ đề HSK3: ${outPacks.length} · Câu âm thanh: ${clips.size}`);
console.log('Từ xuất hiện trước bài dạy:', usage.early);
console.log('Vượt cấp:', [...usage.over].map(([k, a]) => `${k}[${a.slice(0, 3).join('; ')}${a.length > 3 ? ' +' + (a.length - 3) : ''}]`).join('\n  '));
if (checkNew.size) console.log(`Vận dụng: ${checkNew.size} từ dùng trước khi dạy\n  ` + [...checkNew].map(([k, v]) => k + ' (dạy ở ' + v + ')').join('\n  '));
if (warns.length) console.log('CẢNH BÁO\n ' + warns.join('\n '));
if (errors.length) { console.log(`LỖI (${errors.length})\n ` + errors.join('\n ')); process.exitCode = 1; }
