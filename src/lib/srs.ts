import { createEmptyCard, fsrs, Rating, type Card, type Grade } from 'ts-fsrs';
import { WORD, type Word } from './data';
import { getState, update, type SCard, type State } from './store';
/** Ôn tập ngắt quãng bằng thuật toán FSRS: nhắc lại đúng lúc sắp quên. */
const conf = (r: number) => fsrs({ request_retention: r, maximum_interval: 365, enable_fuzz: true, learning_steps: ['10m'], relearning_steps: ['10m'] });
const F = conf(0.9), G = conf(0.86);
const pack = (c: Card): SCard => ({ s: +c.stability.toFixed(3), d: +c.difficulty.toFixed(3), due: +c.due, last: c.last_review ? +c.last_review : 0, r: c.reps, l: c.lapses, st: c.state, e: 0, sc: c.scheduled_days, ls: c.learning_steps || 0 });
const open = (c: SCard): Card => ({ ...createEmptyCard(), stability: c.s, difficulty: c.d, due: new Date(c.due), last_review: c.last ? new Date(c.last) : undefined, reps: c.r, lapses: c.l, state: c.st, scheduled_days: c.sc, learning_steps: c.ls || 0 });
/** Mỗi từ có ba lịch riêng: đọc (khoá = từ), nghe (từ#n), tự nhớ ra để nói/viết (từ#v). */
export type Track = '' | '#n' | '#v';
export const TRACK_VI: Record<Track, string> = { '': 'Đọc', '#n': 'Nghe', '#v': 'Tự nói ra' };
export const splitKey = (k: string): [string, Track] => (k.endsWith('#n') || k.endsWith('#v') ? [k.slice(0, -2), k.slice(-2) as Track] : [k, '']);
export const wordIds = (s: State) => Object.keys(s.cards).filter((k) => !/#[nv]$/.test(k));
export function grade(key: string, g: 1 | 2 | 3 | 4) {
  update((s) => { const [w, t] = splitKey(key); const next = (k: string, gg: number) => { const cur = s.cards[k]; return pack((t ? G : F).next(cur ? open(cur) : createEmptyCard(), new Date(), gg as Grade).card); };
    s.cards = { ...s.cards, [key]: next(key, g) };
    // tự nói ra được thì chắc chắn đọc được; chiều ngược lại thì không
    if (t === '#v' && g >= 3 && s.cards[w] && s.cards[w].due <= Date.now() + 864e5) s.cards = { ...s.cards, [w]: next(w, 3) };
  });
}
export const addCard = (id: string, ok = true) => { for (const t of ['', '#n', '#v'] as Track[]) if (!getState().cards[id + t]) grade(id + t, ok ? Rating.Good : Rating.Again); };
const isDue = (c: SCard, end: number, now: number) => c.due <= end && !(c.sc >= 1 && c.last > now - 4 * 3600e3);
/** thẻ đến hạn tính tới hết hôm nay. Mỗi từ chỉ hỏi một kỹ năng mỗi ngày: kỹ năng đang yếu nhất */
export function dueCards(s: State, now = new Date()): string[] {
  const end = new Date(now); end.setHours(23, 59, 59, 999); const m = new Map<string, [string, number]>();
  for (const [k, c] of Object.entries(s.cards)) { const [w] = splitKey(k); if (!WORD.has(w) || !isDue(c, +end, +now)) continue; const r = recall(c, +now); const o = m.get(w); if (!o || r < o[1]) m.set(w, [k, r]); }
  // hôm nay đã ôn một kỹ năng của từ đó rồi thì để hôm khác
  return [...m.entries()].filter(([w]) => !(['', '#n', '#v'] as Track[]).some((t) => { const c = s.cards[w + t]; return c && c.r > 1 && c.last > +now - 10 * 3600e3 && c.sc >= 1; })).sort((a, b) => a[1][1] - b[1][1]).map((x) => x[1][0]);
}
export function dueForecast(s: State, days: number): number[] {
  const a = Array(days).fill(0); const t0 = new Date(); t0.setHours(0, 0, 0, 0); const first = new Map<string, number>();
  for (const [k, c] of Object.entries(s.cards)) { const w = splitKey(k)[0]; first.set(w, Math.min(first.get(w) ?? Infinity, c.due)); }
  for (const due of first.values()) { const k = Math.max(0, Math.floor((due - +t0) / 864e5)); if (k < days) a[k]++; } return a;
}
/** xác suất còn nhớ ở thời điểm này */
export const recall = (c: SCard, now = Date.now()) => (c.last ? Math.pow(1 + (0.2346 * Math.max(0, now - c.last)) / 864e5 / Math.max(c.s, 0.1), -0.5) : 0);
export type Level = 'new' | 'learning' | 'known' | 'solid';
export const levelOf = (c?: SCard): Level => (!c ? 'new' : c.s < 7 ? 'learning' : c.s < 30 ? 'known' : 'solid');
/** mức nhớ của một từ = kỹ năng yếu nhất trong ba kỹ năng */
export const wordLevel = (s: Pick<State, 'cards'>, id: string): Level => { const c = (['', '#n', '#v'] as Track[]).map((t) => s.cards[id + t]).filter(Boolean); return c.length ? levelOf(c.reduce((a, b) => (b.s < a.s ? b : a))) : 'new'; };
export const LEVEL_VI: Record<Level, string> = { new: 'Chưa học', learning: 'Đang học', known: 'Đã nhớ', solid: 'Nhớ chắc' };
export const learnedWords = (s: State): Word[] => wordIds(s).map((k) => WORD.get(k)!).filter(Boolean);
export const nextDue = (c: SCard) => { const d = Math.round((c.due - Date.now()) / 864e5); return d <= 0 ? 'hôm nay' : d === 1 ? 'ngày mai' : `sau ${d} ngày`; };
