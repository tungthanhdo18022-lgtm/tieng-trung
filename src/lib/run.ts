import { FREE, WORD, lessonOf } from './data';
/** Lưu buổi học đang dở để lần sau mở lại đúng bước đó. Từ và bài được lưu bằng mã, không chép nội dung. */
const KEY = 'tieng-trung.run';
export type Saved<S> = { i: number; q: S[]; ok: number; n: number; miss: [string, number][]; ts: number };
const pack = (_: string, v: any) => (v && typeof v === 'object' ? (v.zh && v.ex && v.ev && v.id && WORD.get(v.id) === v ? { $w: v.id } : v.dialogue && v.grammar ? { $l: v.id } : v.need && v.ck && v.id ? { $f: v.id } : v) : v);
const unpack = (_: string, v: any) => (v && typeof v === 'object' ? (v.$w ? WORD.get(v.$w) : v.$l ? lessonOf(v.$l) : v.$f ? FREE.find((f) => f.id === v.$f) : v) : v);
const all = (): Record<string, string> => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
const put = (m: Record<string, string>) => { try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* bộ nhớ đầy */ } };
export function saveRun<S>(id: string, r: Saved<S>) { const m = all(); delete m[id]; const keep = Object.entries(m).slice(-4); put({ ...Object.fromEntries(keep), [id]: JSON.stringify(r, pack) }); }
export function loadRun<S>(id: string): Saved<S> | null { try { const t = all()[id]; if (!t) return null; const r = JSON.parse(t, unpack) as Saved<S>; return r.q?.length && r.i > 0 && r.i < r.q.length && Date.now() - r.ts < 21 * 864e5 ? r : null; } catch { return null; } }
export function clearRun(id: string) { const m = all(); delete m[id]; put(m); }
export function hasRun(id: string): number { const r = all()[id]; if (!r) return 0; const m = r.match(/^\{"i":(\d+)/); return m ? +m[1] : 0; }
