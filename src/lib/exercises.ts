import { ALIKE, FREE, LESSONS, WORDS, WORD, lessonOf, pic, sentencesOf, wordsOf, type Free, type Lesson, type QuizQ, type Word } from './data';
import { splitKey, wordIds } from './srs';
import { base, decode, fold, isHan, mark, markWord, plain, sample, shuffle, toneOf } from './text';
import { advise, CONFUSE_F, CONFUSE_I, INITIALS, MINIMAL, TONES } from '../content/sounds';
import { splitSyl } from './voice';
import { getState, type SCard } from './store';

export type Opt = { t?: string; zh?: string; py?: string[]; pic?: string; ok: boolean; note?: string; say?: string[] };
export type Show = { zh?: string; word?: Word; plainPy?: boolean; vi?: string; pic?: string; sent?: string; blankA?: string; blankB?: string; big?: string };
export type Ex = {
  id: string; kind: 'choice' | 'type' | 'order' | 'write' | 'speak' | 'match' | 'free' | 'dict'; skill: string; ask: string; word?: string; sounds?: string[];
  show?: Show; play?: { word?: Word; syl?: string; sent?: string; role?: string }; opts?: Opt[]; layout?: 'two' | 'pics';
  answer: string; why?: string; after?: { zh: string; vi: string }; sent?: { zh: string; vi: string; hint?: string }; char?: string; syls?: string[]; chars?: string[]; refUrl?: string; pairs?: Word[]; p?: string[]; free?: Free; hint?: string; card?: string;
};
const soundKeys = (p: string[]) => p.flatMap((s) => { const x = splitSyl(s); return ['t:' + x.t]; });
const first = (vi: string) => vi.split(/[;(]/)[0].trim() || vi;
/** chọn đáp án nhiễu: cùng bài, cùng loại từ, nghĩa khác hẳn */
export function distract(w: Word, n: number, key: 'vi' | 'zh' = 'vi'): Word[] {
  const near = WORDS.filter((x) => x.id !== w.id && x.zh !== w.zh && x.lv <= Math.max(w.lv, 1) && fold(first(x.vi)) !== fold(first(w.vi)) && !fold(x.vi).split(/[;,]/).some((a) => fold(w.vi).split(/[;,]/).map((b) => b.trim()).includes(a.trim())));
  const sc = (x: Word) => (x.l === w.l ? 3 : 0) + (x.pos[0] === w.pos[0] ? 3 : 0) + (key === 'zh' ? [...x.zh].filter((c) => w.zh.includes(c)).length * 3 + (x.zh.length === w.zh.length ? 2 : 0) : 0) + Math.random() * 3.5;
  const out: Word[] = []; for (const x of near.map((x) => [sc(x), x] as const).sort((a, b) => b[0] - a[0]).map((a) => a[1])) { if (!out.some((o) => o.zh === x.zh || fold(first(o.vi)) === fold(first(x.vi)))) out.push(x); if (out.length === n) break; } return out;
}
const exOf = (w: Word) => ({ zh: w.ex, vi: w.ev }); const P = (w: Word) => w.p.split('.');
const whyW = (w: Word) => `${w.zh} (${markWord(P(w))}): ${w.vi}.${w.tip ? ' ' + w.tip : ''}`;
type WK = 'hear' | 'mean' | 'recall' | 'tone' | 'type' | 'cloze' | 'pic' | 'sent' | 'order' | 'speak';
export function wordEx(w: Word, kind: WK): Ex {
  const p = P(w), id = `${kind}:${w.id}`; const common = { id, word: w.id, sounds: soundKeys(p) };
  if (kind === 'hear') return { ...common, kind: 'choice', skill: 'listen', ask: 'Nghe rồi chọn nghĩa', play: { word: w }, opts: shuffle([{ t: w.vi, ok: true }, ...distract(w, 3).map((x) => ({ t: x.vi, ok: false, note: `"${x.vi}" là ${x.zh} (${markWord(P(x))}).` }))]), answer: w.vi, why: whyW(w), after: exOf(w) };
  if (kind === 'recall') return { ...common, kind: 'choice', skill: 'recall', ask: 'Chọn từ tiếng Trung', show: { vi: w.vi }, layout: 'two', opts: shuffle([{ zh: w.zh, ok: true, say: p }, ...distract(w, 3, 'zh').map((x) => ({ zh: x.zh, ok: false, say: P(x), note: `${x.zh} (${markWord(P(x))}) nghĩa là "${x.vi}".` }))]), answer: w.zh, why: whyW(w), after: exOf(w) };
  if (kind === 'pic' && pic(w.id)) { const ds = distract(w, 40).filter((x) => pic(x.id) && pic(x.id) !== pic(w.id)).slice(0, 2); if (ds.length === 2) return { ...common, kind: 'choice', skill: 'listen', ask: 'Nghe rồi chọn hình', play: { word: w }, layout: 'pics', opts: shuffle([{ pic: pic(w.id)!, t: '', ok: true }, ...ds.map((x) => ({ pic: pic(x.id)!, ok: false, note: `Hình bạn chọn là ${x.zh} (${markWord(P(x))}): ${x.vi}.` }))]), answer: w.zh, why: whyW(w), after: exOf(w) }; }
  if (kind === 'tone' && p.some((s) => toneOf(s) !== 5)) {
    const right = markWord(p); const set = new Map<string, string[]>(); let g = 0; while (set.size < 3 && g++ < 60) { const q = p.map((s) => (toneOf(s) !== 5 && Math.random() < 0.6 ? base(s) + (1 + Math.floor(Math.random() * 4)) : s.toLowerCase())); const m = markWord(q); if (fold(m) === fold(right) && m.toLowerCase() !== right.toLowerCase()) set.set(m, q); }
    const lead = (q: string[]) => { const i = q.findIndex((s, j) => s.toLowerCase() !== p[j].toLowerCase()); return i < 0 ? '' : advise('t', String(toneOf(p[i])), String(toneOf(q[i]))); };
    return { ...common, kind: 'choice', skill: 'tone', ask: 'Nghe kỹ rồi chọn đúng thanh điệu', show: { zh: w.zh }, play: { word: w }, layout: 'two', opts: shuffle([{ py: p, ok: true }, ...[...set.values()].map((q) => ({ py: q, ok: false, note: lead(q) }))]), answer: right, why: whyW(w) };
  }
  if (kind === 'type') return { ...common, kind: 'type', skill: 'type', ask: 'Gõ pinyin của từ này', show: { zh: w.zh }, play: { word: w }, answer: markWord(p), p, why: whyW(w) };
  if (kind === 'cloze') {
    const t = w.ex.split(' '); const i = t.findIndex((k) => k.split('|')[0] === w.zh); if (i >= 0 && t.length > 3) { const ds = distract(w, 2, 'zh').filter((x) => !plain(w.ex).includes(x.zh)); if (ds.length === 2) return { ...common, kind: 'choice', skill: 'cloze', ask: 'Điền từ vào chỗ trống', show: { blankA: t.slice(0, i).join(' '), blankB: t.slice(i + 1).join(' '), vi: w.ev }, opts: shuffle([{ zh: w.zh, ok: true, say: p }, ...ds.map((x) => ({ zh: x.zh, ok: false, say: P(x), note: `${x.zh} nghĩa là "${x.vi}", không hợp câu này.` }))]), answer: w.zh, why: whyW(w), after: exOf(w) }; }
  }
  if (kind === 'sent') return sentEx([w.ex, w.ev], WORDS.filter((x) => x.l === w.l && x.id !== w.id).map((x) => x.ev), w.id);
  if (kind === 'order' && decode(w.ex).filter((k) => k.p.length).length >= 3) return { ...common, kind: 'order', skill: 'order', ask: 'Ghép thành câu tiếng Trung', sent: { zh: w.ex, vi: w.ev }, answer: plain(w.ex), after: exOf(w), why: w.tip };
  if (kind === 'speak') return { ...common, kind: 'speak', skill: 'speak', ask: 'Đọc to từ này', show: { word: w }, syls: p.map((s) => s.toLowerCase()), chars: [...w.zh].filter(isHan), answer: markWord(p) };
  return { ...common, kind: 'choice', skill: 'read', ask: 'Từ này nghĩa là gì?', show: { zh: w.zh }, opts: shuffle([{ t: w.vi, ok: true }, ...distract(w, 3).map((x) => ({ t: x.vi, ok: false, note: `"${x.vi}" là ${x.zh} (${markWord(P(x))}).` }))]), answer: w.vi, why: whyW(w), after: exOf(w) };
}
export function sentEx([z, vi]: [string, string], others: string[], word?: string): Ex {
  const o = sample([...new Set(others)].filter((x) => fold(x) !== fold(vi) && Math.abs(x.length - vi.length) < 26), 2);
  return { id: 'sent:' + plain(z), kind: 'choice', skill: 'listen', word, ask: 'Nghe cả câu rồi chọn nghĩa', play: { sent: z }, opts: shuffle([{ t: vi, ok: true }, ...o.map((t) => ({ t, ok: false }))]), answer: vi, after: { zh: z, vi } };
}
export const orderEx = ([z, vi]: [string, string], hint?: string): Ex => ({ id: 'order:' + plain(z), kind: 'order', skill: 'order', ask: 'Ghép thành câu tiếng Trung', sent: { zh: z, vi, hint }, answer: plain(z), after: { zh: z, vi }, why: hint });
export const quizEx = (q: QuizQ): Ex => ({ id: 'quiz:' + plain(q.full) + q.o[0], kind: 'choice', skill: 'cloze', ask: 'Chọn từ đúng điền vào chỗ trống', show: { blankA: q.a, blankB: q.b, vi: q.vi }, opts: shuffle(q.o.map((zh, i) => ({ zh, ok: i === 0 }))), answer: q.o[0], why: q.why, after: { zh: q.full, vi: q.vi } });
export const writeEx = (c: string, hint: string): Ex => ({ id: 'write:' + c, kind: 'write', skill: 'write', ask: 'Viết chữ này', char: c, answer: c, why: hint });
export const matchEx = (ws: Word[]): Ex => ({ id: 'match:' + ws.map((w) => w.id).join(), kind: 'match', skill: 'read', ask: 'Nối từ với nghĩa', pairs: ws, answer: '' });
/** chọn đúng chữ giữa các chữ gần hình, gần âm */
export function alikeEx(w: Word): Ex | null {
  const cs = [...w.zh]; for (const c of shuffle(cs)) { const g = ALIKE.find((x) => x.includes(c)); if (!g) continue; const o = g.filter((x) => x !== c && !WORDS.some((k) => k.zh === cs.map((y) => (y === c ? x : y)).join('') && k.p === w.p)); if (!o.length) continue; const p = P(w);
    return { id: 'alike:' + w.id, kind: 'choice', skill: 'alike', word: w.id, ask: 'Chữ nào viết đúng?', show: { vi: `${w.vi} (${markWord(p)})` }, play: { word: w }, layout: 'two', opts: shuffle([{ zh: w.zh, ok: true }, ...o.slice(0, 3).map((x) => ({ zh: cs.map((y) => (y === c ? x : y)).join(''), ok: false, note: `Chữ ${x}${WORDS.find((k) => k.zh === x) ? ` là "${first(WORDS.find((k) => k.zh === x)!.vi)}"` : ' là chữ khác'}, trông giống ${c}.` }))]), answer: w.zh, why: whyW(w), after: exOf(w) }; } return null;
}
/** nghe cả câu rồi chép lại bằng chữ Hán hoặc pinyin */
export const dictEx = ([z, vi]: [string, string]): Ex => ({ id: 'dict:' + plain(z), kind: 'dict', skill: 'dict', ask: 'Nghe rồi gõ lại cả câu', play: { sent: z }, p: decode(z).flatMap((k) => k.p), answer: plain(z), after: { zh: z, vi } });
export const freeEx = (f: Free): Ex => ({ id: 'free:' + f.id, kind: 'free', skill: 'free', ask: 'Tự trả lời', free: f, hint: f.h, answer: plain(f.zh), after: { zh: f.zh, vi: f.vi } });
/** nghe một âm tiết, chọn thanh */
export function toneSylEx(s: string): Ex {
  const t = toneOf(s); return { id: 'tone-syl:' + s, kind: 'choice', skill: 'tone', sounds: ['t:' + t], ask: 'Bạn nghe thấy thanh nào?', play: { syl: s }, layout: 'two', opts: [1, 2, 3, 4].map((k) => ({ py: [base(s) + k], ok: k === t, note: advise('t', String(t), String(k)), say: [base(s) + k] })), answer: mark(s), why: `${mark(s)} là ${TONES[t - 1].name.toLowerCase()}: ${TONES[t - 1].how}` };
}
export function pairSylEx([a, b]: [string, string]): Ex {
  const [x, y] = Math.random() < 0.5 ? [a, b] : [b, a]; const X = splitSyl(x), Y = splitSyl(y); const kind = X.i !== Y.i ? 'i' : X.f !== Y.f ? 'f' : 't'; const A = kind === 'i' ? X.i : kind === 'f' ? X.f : String(X.t), B = kind === 'i' ? Y.i : kind === 'f' ? Y.f : String(Y.t);
  return { id: 'pair:' + [a, b].join(), kind: 'choice', skill: kind === 't' ? 'tone' : 'listen', sounds: A ? [`${kind}:${A}`] : [], ask: 'Bạn nghe thấy âm nào?', play: { syl: x }, layout: 'two', opts: shuffle([{ py: [x], ok: true, say: [x] }, { py: [y], ok: false, say: [y] }]), answer: mark(x), why: A ? advise(kind, A, B) : '' };
}
export const speakSyl = (s: string): Ex => ({ id: 'say:' + s, kind: 'speak', skill: 'speak', ask: 'Nghe mẫu rồi đọc to', show: { big: s }, syls: s.split('.'), answer: markWord(s.split('.')) });
export const starterQuiz = (q: { q: string; a: string[]; why: string }): Ex => ({ id: 'sq:' + q.q, kind: 'choice', skill: 'read', ask: q.q, opts: shuffle(q.a.map((t, i) => ({ t, ok: i === 0 }))), answer: q.a[0], why: q.why });

const cyc = <T,>(a: T[], i: number) => a[i % a.length];
/** kiểm tra nhanh sau khi học một nhóm từ */
export function checkWords(ws: Word[], round: 0 | 1): Ex[] { const k: WK[][] = [['hear', 'mean', 'pic'], ['recall', 'tone', 'cloze', 'type']]; return shuffle(ws).map((w, i) => wordEx(w, cyc(k[round], i))); }
const quizBank = (L: Lesson) => L.quiz.map(quizEx);
export function lessonMix(id: string): Ex[] {
  const L = lessonOf(id), ws = shuffle(wordsOf(id)), S = shuffle(sentencesOf(id)), vis = S.map((x) => x[1]); const long = S.filter(([z]) => { const n = decode(z).filter((k) => k.p.length).length; return n >= 4 && n <= 9; });
  const out: Ex[] = [matchEx(sample(ws, 5)), ...ws.slice(0, 2).map((w) => wordEx(w, 'type')), ...ws.slice(2, 5).map((w) => wordEx(w, 'tone')), ...ws.slice(5, 7).map((w) => wordEx(w, 'cloze')), ...S.slice(0, 3).map((x) => sentEx(x, vis)), ...long.slice(0, 3).map((x) => orderEx(x)), ...ws.slice(7, 9).map((w) => wordEx(w, 'speak'))]; if (L) out.push(...sample(quizBank(L), 3)); else out.push(...ws.slice(9, 13).map((w, i) => wordEx(w, i % 2 ? 'recall' : 'cloze')));
  return [out[0], ...shuffle(out.slice(1))];
}
export function lessonTest(id: string): Ex[] {
  const L = lessonOf(id), ws = shuffle(wordsOf(id)), S = shuffle(sentencesOf(id)), vis = S.map((x) => x[1]); const long = S.filter(([z]) => { const n = decode(z).filter((k) => k.p.length).length; return n >= 4 && n <= 8; });
  return [...ws.slice(0, 3).map((w) => wordEx(w, 'hear')), ...S.slice(0, 2).map((x) => sentEx(x, vis)), ...ws.slice(3, 6).map((w) => wordEx(w, 'mean')), ...ws.slice(6, 8).map((w) => wordEx(w, 'recall')), ...ws.slice(8, 10).map((w) => wordEx(w, 'tone')), ...(L ? sample(quizBank(L), 4) : ws.slice(10, 14).map((w) => wordEx(w, 'cloze'))), ...long.slice(0, 2).map((x) => orderEx(x))];
}
/** câu hỏi ôn đúng kỹ năng của thẻ, khó dần theo độ nhớ */
export function reviewEx(key: string, c?: SCard): Ex { const [id, t] = splitKey(key); const w = WORD.get(id)!; const st = c?.s ?? 0; const quiet = getState().profile.quiet; const k: WK[] = t === '#n' ? (st < 8 ? ['hear', 'pic'] : ['hear', 'tone', 'sent']) : t === '#v' ? (st < 8 ? ['recall', 'cloze'] : ['recall', 'type', 'order']) : st < 8 ? ['mean'] : ['mean', 'cloze']; const e = t === '#v' && st >= 8 && !quiet && Math.random() < 0.25 ? wordEx(w, 'speak') : t === '' && st >= 8 && Math.random() < 0.3 ? alikeEx(w) || wordEx(w, 'mean') : wordEx(w, k[Math.floor(Math.random() * k.length)]); return { ...e, card: key }; }
/** ba câu đại diện khi quay lại sau thời gian nghỉ: từ, câu và cách ghép câu của các bài gần nhất */
export function comebackSet(): Ex[] { const s = getState(); const done = LESSONS.filter((l) => s.units[l.id + ':w1']).slice(-3); const ws = done.flatMap((l) => wordsOf(l.id)).filter((w) => s.cards[w.id]); const S = done.flatMap((l) => sentencesOf(l.id)).filter(([z]) => { const n = decode(z).filter((k) => k.p.length).length; return n >= 4 && n <= 7; }); const w = sample(ws.length ? ws : WORDS.slice(0, 20), 2); return [wordEx(w[0], 'hear'), wordEx(w[1], 'recall'), S.length ? orderEx(sample(S, 1)[0]) : wordEx(w[0], 'cloze')]; }
/** kiểm tra cụm năm bài: trộn kỹ năng, ưu tiên câu ví dụ ít gặp */
export function clusterSet(lv: number, to: number): Ex[] {
  const Ls = LESSONS.filter((l) => l.lv === lv && l.no > to - 5 && l.no <= to); const ws = shuffle(Ls.flatMap((l) => wordsOf(l.id))); const S = shuffle(Ls.flatMap((l) => l.grammar.flatMap((g) => [...g.ex, ...(g.forms.filter(Boolean) as [string, string][])]))); const mid = S.filter(([z]) => { const n = decode(z).filter((k) => k.p.length).length; return n >= 4 && n <= 8; }); const vis = S.map((x) => x[1]); const al = ws.map(alikeEx).filter(Boolean) as Ex[];
  return [...ws.slice(0, 3).map((w) => wordEx(w, 'hear')), ...S.slice(0, 3).map((x) => sentEx(x, vis)), ...ws.slice(3, 6).map((w) => wordEx(w, 'mean')), ...al.slice(0, 2), ...ws.slice(6, 8).map((w) => wordEx(w, 'tone')), ...sample(Ls.flatMap((l) => l.quiz), 4).map(quizEx), ...mid.slice(0, 3).map((x) => orderEx(x)), dictEx(mid[4] || S[5])];
}
/** bài tự nói, tự viết cuối bài: một tình huống, một câu nghe chép, một câu ghép, và một lỗi cũ chưa sửa */
export function homework(id: string): Ex[] {
  const s = getState(); const f = FREE.filter((x) => x.l === id); const S = shuffle(sentencesOf(id)).filter(([z]) => { const n = decode(z).flatMap((k) => k.p).length; return n >= 3 && n <= 8; }); const old = s.wrong.find((m) => !m.fixed && m.word && WORD.has(m.word)); const al = shuffle(wordsOf(id)).map(alikeEx).find(Boolean);
  const mix = S.slice(1).find(([z]) => decode(z).filter((k) => k.p.length).length >= 3);
  return [dictEx(S[0]), ...(mix ? [orderEx(mix)] : []), ...(al ? [al] : []), ...(old ? [wordEx(WORD.get(old.word!)!, 'recall')] : []), ...f.slice(0, 1).map(freeEx)];
}
let sents: Map<string, [string, string]> | null = null;
const sentMap = () => (sents ||= new Map(LESSONS.flatMap((l) => sentencesOf(l.id)).map((x) => [plain(x[0]), x])));
/** dựng lại câu hỏi từ sổ câu sai */
export function fromMistake(m: { id: string; word?: string }): Ex | null {
  const at = m.id.indexOf(':'), k = m.id.slice(0, at), v = m.id.slice(at + 1); const w = m.word ? WORD.get(m.word) : undefined; let e: Ex | null = null;
  if (w && k === 'alike') e = alikeEx(w); else if (w) e = wordEx(w, (['hear', 'mean', 'recall', 'tone', 'type', 'cloze', 'sent', 'order', 'pic'].includes(k) ? k : 'mean') as WK);
  else if (k === 'quiz') { const q = LESSONS.flatMap((l) => l.quiz).find((x) => plain(x.full) + x.o[0] === v); e = q ? quizEx(q) : null; }
  else if (k === 'write') e = writeEx(v, 'Nhớ lại thứ tự nét rồi viết.');
  else if (k === 'tone-syl') e = toneSylEx(v); else if (k === 'pair') e = pairSylEx(v.split(',') as [string, string]);
  else { const x = sentMap().get(v); if (x) e = k === 'dict' ? dictEx(x) : k === 'sent' ? sentEx(x, [...sentMap().values()].slice(0, 90).map((y) => y[1])) : orderEx(x); }
  return e && { ...e, id: m.id };
}
export function skillSet(skill: string, n = 12): Ex[] {
  const s = getState(); let ws = wordIds(s).map((k) => WORD.get(k)!).filter(Boolean); if (ws.length < 8) ws = WORDS.filter((w) => w.lv === 1).slice(0, 40); const weak = new Set(s.wrong.filter((m) => m.word).map((m) => m.word!)); ws = shuffle(ws).sort((a, b) => Number(weak.has(b.id)) - Number(weak.has(a.id))); const half = [...ws.slice(0, n / 2), ...sample(ws.slice(n / 2), n / 2)];
  const m: Record<string, WK[]> = { listen: ['hear', 'sent', 'pic'], read: ['mean'], tone: ['tone'], type: ['type'], order: ['order'], cloze: ['cloze'], speak: ['speak'], recall: ['recall'] };
  if (skill === 'write') { const cs = LESSONS.filter((l) => wordsOf(l.id).some((w) => s.cards[w.id])).flatMap((l) => l.chars); return sample(cs.length ? cs : LESSONS[0].chars, 8).map(([c, h]) => writeEx(c, h)); }
  if (skill === 'alike') { const a = ws.map(alikeEx).filter(Boolean) as Ex[]; return a.slice(0, n); }
  if (skill === 'dict' || skill === 'order') { const Ls = LESSONS.filter((l) => wordsOf(l.id).some((w) => s.cards[w.id])); const S = (Ls.length ? Ls : LESSONS.slice(0, 1)).flatMap((l) => sentencesOf(l.id)).filter(([z]) => { const k = decode(z).filter((x) => x.p.length).length; return k >= 3 && k <= 8; }); return sample(S, skill === 'dict' ? 8 : n).map((x) => (skill === 'dict' ? dictEx(x) : orderEx(x))); }
  if (skill === 'free') { const f = FREE.filter((x) => s.units[x.l + ':g'] || s.units[x.l + ':w2']); return sample(f.length ? f : FREE.slice(0, 2), 4).map(freeEx); }
  return half.map((w, i) => wordEx(w, cyc(m[skill] || ['mean'], i)));
}
export function soundSet(k: string): { listen: Ex[]; speak: Ex[] } {
  const [kind, id] = k.split(':'); const okSyl = (s: string) => { const x = splitSyl(s); return kind === 't' ? String(x.t) === id : kind === 'i' ? x.i === id : x.f === id; };
  const pairs = MINIMAL.flatMap((m) => m.pairs).filter((p) => p.some(okSyl)); const ws = shuffle(WORDS.filter((w) => w.lv <= 2 && w.p.split('.').length <= 2 && w.p.split('.').some(okSyl) && !w.p.includes('5'))).slice(0, 5);
  const own = kind === 'i' ? INITIALS.find((x) => x.id === id)?.ex || [] : []; const listen = (pairs.length ? sample(pairs, 5) : sample(MINIMAL.flatMap((m) => m.pairs), 5)).map(pairSylEx);
  return { listen, speak: [...sample(own, 2).map(speakSyl), ...ws.map((w) => wordEx(w, 'speak'))].slice(0, 6) };
}
export { CONFUSE_F, CONFUSE_I };
