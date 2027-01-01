import { decode, isHan } from './text';
export type Word = { id: string; zh: string; p: string; pos: string; lv: number; l: string; vi: string; hv?: string; tr?: string; ex: string; ev: string; tip?: string };
export type Pair = [string, string];
export type Grammar = { t: string; f: string; d: string; ex: Pair[]; bad: [string, string, string][]; blocks: [string, string, string][]; forms: (Pair | null)[]; drills: { vi: string; zh: string; h: string }[] };
export type QuizQ = { a: string; b: string; full: string; o: string[]; vi: string; why: string };
export type Lesson = { id: string; lv: number; no: number; title: string; zh: string; sub: string; goals: string[]; words: string[]; guide: { t: string; d: string; ex: Pair[] }[]; scene: string; dialogue: [string, string, string][]; questions: { q: string; a: string[] }[]; grammar: Grammar[]; quiz: QuizQ[]; chars: Pair[]; note: string };
export type Pack = { id: string; lv: 3; no: number; title: string; words: string[] };
export type ExamBank = { qa: { q: string; o: string[]; vi: string; av: string }[]; pic: { say: [string, string][]; w: string; vi: string }[]; read: { x: string; q: string; o: string[]; vi: string }[]; dq: { say: [string, string][]; q: string; o: string[]; vi: string }[] };
export type CharInfo = { c: string; py: string; hv: string; rad: string; dec: string; type: string; sem: string; pho: string; phoPy: string };

export type Free = { id: string; l: string; q: string; h: string; zh: string; vi: string; ck: string; need: string[][] };
export type Turn = { r: string; say: string; sv: string; q: string; zh: string; vi: string; need: string[][]; h: string };
export type Scene = { id: string; l: string; t: string; ctx: string; ev: string; turns: Turn[] };
export type Read = { id: string; l: string; k: string; t: string; lines: Pair[]; qs: { q: string; a: string[]; why: string }[] };
export type Corner = { g: string; t: string; sign: string; fix: string; test: string; go: string; ex: Pair[] };

/** một câu chia cụm để nghe chép, nhắc lại, nói đuổi. t: cụm cần nghe, o: ý đúng */
export type LabForm = { s: string; u: string[]; vi: string; t: number; o: string };
export type LabScene = { id: string; n: number; l: string; t: string; ask: string; hint: string; tip: string; f: [LabForm, LabForm, LabForm]; swap: { q: string; zh: string; vi: string; need: string[][] }; cue: [string, string]; role: { q: string; zh: string; vi: string; need: string[][]; ck: string } };
export type LabTopic = { id: string; l: string; t: string; q: string; kind: 'slot' | 'order' | 'bill' | 'duty' | 'seat'; ans: string; zh: string; vi: string; alt: [string, string]; facts: [string, string[]][]; noisy: { u: string[]; at: number; zh: string; q: string; qv: string; key: string[]; val: string; yes: [string, string]; fix: [string, string] }; say: { zh: string; vi: string; note: string; r: string; rv: string; need: string[][] }[] };

export const BASE = import.meta.env.BASE_URL;
const get = async <T,>(f: string): Promise<T> => { const r = await fetch(`${BASE}data/${f}`); if (!r.ok) throw new Error(`Không tải được ${f}`); return r.json(); };

export let WORDS: Word[] = [];
export const WORD = new Map<string, Word>();
export const BY_ZH = new Map<string, Word[]>();
export let LESSONS: Lesson[] = [];
export let PACKS: Pack[] = [];
export let EXAM: Record<string, ExamBank> = {};
export let HANDWRITE = '';
export let PICS: Record<string, string> = {};
export let FREE: Free[] = [];
export let SCENES: Scene[] = [];
export let READS: Read[] = [];
export let CORNER: Corner[] = [];
export let LAB: LabScene[] = [];
export let TOPICS: LabTopic[] = [];
export let MEASURE: Record<string, string[]> = {};
export let ALIKE: string[][] = [];
export async function loadCore() {
  const [w, c, p, m] = await Promise.all([get<Word[]>('words.json'), get<{ lessons: Lesson[]; packs: Pack[]; exam: Record<string, ExamBank>; hw: string }>('course.json'), get<Record<string, string>>('pics.json'), get<{ free: Free[]; scenes: Scene[]; reads: Read[]; corner: Corner[]; measure: Record<string, string[]>; alike: string[][]; lab: LabScene[]; topics: LabTopic[] }>('more.json')]);
  FREE = m.free; SCENES = m.scenes; READS = m.reads; CORNER = m.corner; MEASURE = m.measure; ALIKE = m.alike; LAB = m.lab; TOPICS = m.topics;
  WORDS = w; LESSONS = c.lessons; PACKS = c.packs; EXAM = c.exam; HANDWRITE = c.hw; PICS = p;
  for (const x of w) { WORD.set(x.id, x); BY_ZH.set(x.zh, [...(BY_ZH.get(x.zh) || []), x]); }
}
export const pic = (id: string) => (PICS[id] ? `${BASE}pics/${PICS[id]}.svg` : null);
export const lessonOf = (id: string) => LESSONS.find((l) => l.id === id);
export const packOf = (id: string) => PACKS.find((l) => l.id === id);
export const wordsOf = (id: string): Word[] => (lessonOf(id)?.words || packOf(id)?.words || []).map((w) => WORD.get(w)!).filter(Boolean);
/** tìm từ ứng với một chữ/từ trong câu, ưu tiên đúng cách đọc */
export function lookup(zh: string, p: string[] = []): Word | undefined {
  const c = BY_ZH.get(zh); if (!c) return; const k = p.join('.');
  return c.find((w) => w.p === k) || c[0];
}
const NAMES: Record<string, string> = { 阿明: 'Minh (tên người)', 李月: 'Lý Nguyệt (tên người)', 小明: 'Tiểu Minh (tên người)', 小兰: 'Lan (tên người)', 小白: 'Tiểu Bạch (tên mèo)', 王: 'họ Vương', 李: 'họ Lý', 越南: 'Việt Nam', 越南语: 'tiếng Việt', 河内: 'Hà Nội', 北京: 'Bắc Kinh', 上海: 'Thượng Hải', 星期几: 'thứ mấy', 肉菜: 'món mặn', 点儿: 'một chút', 玩儿: 'chơi', 话: 'lời nói' };
export const nameOf = (zh: string) => NAMES[zh];

let charP: Promise<{ map: Map<string, CharInfo>; rads: Record<string, [string, string]> }> | null = null;
export function loadChars() {
  return (charP ||= get<{ chars: string[][]; rads: Record<string, [string, string]> }>('chars.json').then((j) => ({ rads: j.rads, map: new Map(j.chars.map(([c, py, hv, rad, dec, type, sem, pho, phoPy]) => [c, { c, py, hv, rad, dec, type, sem, pho, phoPy }])) })));
}
export type DictRow = { id: string; zh: string; p: string; pos: string; lv: number; tr: string; hv: string; vi: string };
const dictP: Record<number, Promise<DictRow[]>> = {};
export const loadDict = (lv: number) => (dictP[lv] ||= get<string[][]>(`dict${lv}.json`).then((a) => a.map(([id, zh, p, pos, tr, hv, vi]) => ({ id, zh, p, pos, tr, hv, vi, lv }))));
export const LV_NAME = (lv: number) => (lv === 7 ? 'HSK 7–9' : `HSK ${lv}`);
export const hanOf = (s: string) => [...s].filter(isHan);
/** các câu mẫu đã học tới bài hiện tại (dùng cho bài tập ghép câu, nghe câu) */
export function sentencesOf(id: string): Pair[] {
  const L = lessonOf(id); if (!L) return wordsOf(id).map((w) => [w.ex, w.ev] as Pair);
  const out: Pair[] = [...wordsOf(id).map((w) => [w.ex, w.ev] as Pair), ...L.grammar.flatMap((g) => [...g.ex, ...(g.forms.filter(Boolean) as Pair[]), ...g.drills.map((d) => [d.zh, d.vi] as Pair)])];
  const seen = new Set<string>(); return out.filter(([z]) => { const k = decode(z).map((t) => t.t).join(''); if (seen.has(k)) return false; seen.add(k); return true; });
}
const POS: Record<string, string> = { 名: 'danh từ', 动: 'động từ', 形: 'tính từ', 副: 'phó từ', 代: 'đại từ', 数: 'số từ', 量: 'lượng từ', 介: 'giới từ', 连: 'liên từ', 助: 'trợ từ', 叹: 'thán từ', 数量: 'số lượng từ', 前缀: 'tiền tố', 后缀: 'hậu tố', 拟声: 'từ tượng thanh', 短语: 'cụm từ' };
export const posVi = (s: string) => s.split(/[、，,（）()]+/).filter(Boolean).map((x) => POS[x] || '').filter(Boolean).join(', ');
