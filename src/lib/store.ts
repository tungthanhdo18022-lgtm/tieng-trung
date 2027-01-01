import { useSyncExternalStore } from 'react';
import type { Card } from 'ts-fsrs';
/** Toàn bộ tiến độ học, lưu trong trình duyệt của người học. */
export type Profile = { done: boolean; name: string; mins: number; days: number[]; target: 1 | 2 | 3; date: string; start: 'zero' | 'pinyin' | 'h1' | 'h2'; region: 'bac' | 'trung' | 'nam'; quiet: boolean };
export type Settings = { py: 'always' | 'new' | 'tap'; rate: number; theme: 'auto' | 'light' | 'dark'; autoplay: boolean; sfx: boolean; size: 0 | 1 | 2; look?: number };
export type SCard = { s: number; d: number; due: number; last: number; r: number; l: number; st: number; e: number; sc: number; ls: number };
export type DayLog = { sec: number; n: number; ok: number; units: string[]; rev: number; speak: number; sk?: Record<string, [number, number, number]> };
export type Mistake = { id: string; kind: string; word?: string; q: string; right: string; mine: string; day: string; fixed?: boolean; n?: number };
export type PlanTask = { id: string; kind: 'review' | 'warm' | 'unit' | 'weak' | 'mock' | 'again' | 'back'; why?: string; from?: string; unit?: string; mins: number; focus?: string; done?: boolean; n?: number };
export type MockRes = { id: string; lv: number; day: string; ts: number; parts: { name: string; ok: number; n: number }[]; score: number; det?: { i: number; part: string; ok: boolean; blank: boolean; why?: string }[] };
/** bằng chứng cho từng nhiệm vụ: 1 đã gặp, 2 làm được khi có gợi ý, 3 tự trả lời, 4 nhớ lại ở lần sau */
export type Proof = { st: 1 | 2 | 3 | 4; day: string; first: string; last: string };
/** một lượt luyện nghe & nói. f: câu nào (0 A, 1 B, 2 C chưa từng gặp); hear: 2 đúng ngay, 1 đúng khi thử lại, 0 chưa đúng; lv: mức chép 1–4; aid: đã mở chữ hay gợi ý; cap: mức chữ cuối khi nói đuổi; own: 2 tự đáp, 1 có gợi ý, 0 chưa được; swap: đổi chi tiết; voice: nghe hiểu giọng khác; test: lượt kiểm tra lại */
export type LabRun = { d: string; f: number; hear?: 0 | 1 | 2; lv?: 1 | 2 | 3 | 4; typed?: boolean; aid?: boolean; echo?: number; follow?: number; cap?: 'both' | 'han' | 'none'; own?: 0 | 1 | 2; swap?: 0 | 1 | 2; voice?: boolean; cause?: string; test?: boolean; week?: boolean; note?: string };
/** một đoạn nghe rồi xác nhận: số ý giữ được, thao tác đúng ngay, hỏi lại được, sửa hiểu lầm được */
export type TopicRun = { d: string; kept?: number; act?: boolean; ask?: boolean; fix?: boolean; aid?: boolean };
export type Ask = { id: string; text: string; note: string; where: string; day: string; done?: boolean };
export type State = {
  v: 1; created: string; profile: Profile; set: Settings;
  units: Record<string, { day: string; score?: number }>;
  cards: Record<string, SCard>; star: string[];
  skill: Record<string, [number, number]>;
  sound: Record<string, [number, number]>;
  log: Record<string, DayLog>; wrong: Mistake[]; mock: MockRes[];
  plan: { day: string; tasks: PlanTask[]; light?: boolean; note?: string } | null;
  nv: Record<string, Proof>; again: { id: string; due: string; n: number }[]; hw: Record<string, { n: number; best: number; day: string }>;
  asks: Ask[]; given: { unit: string; from: string }[]; saved: [string, string][]; todayMins: { day: string; mins: number } | null;
  lab: Record<string, LabRun[]>; topic: Record<string, TopicRun[]>; misread: number;
};
export const dayStr = (d: Date = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseDay = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s: string, n: number) => { const d = parseDay(s); d.setDate(d.getDate() + n); return dayStr(d); };
export const diffDays = (a: string, b: string) => Math.round((+parseDay(b) - +parseDay(a)) / 864e5);
const KEY = 'tieng-trung.v1';
export const fresh = (): State => ({
  v: 1, created: dayStr(), profile: { done: false, name: '', mins: 30, days: [1, 2, 3, 4, 5, 6, 0], target: 1, date: '', start: 'zero', region: 'bac', quiet: false },
  set: { py: 'always', rate: 1, theme: 'light', autoplay: true, sfx: true, size: 0, look: 2 }, units: {}, cards: {}, star: [], skill: {}, sound: {}, log: {}, wrong: [], mock: [], plan: null, nv: {}, again: [], hw: {}, asks: [], given: [], saved: [], todayMins: null, lab: {}, topic: {}, misread: 0,
});
/** Bộ màu mới (look 2) mặc định sáng: bản cũ đang "theo máy" thì chuyển sang sáng một lần, sau đó giữ đúng lựa chọn của người dùng */
const looks = (c: Settings): Settings => (c.look === 2 ? c : { ...c, look: 2, theme: c.theme === 'dark' ? 'dark' : 'light' });
function load(): State {
  try { const j = JSON.parse(localStorage.getItem(KEY) || 'null'); if (j?.v === 1) { const f = fresh(); return { ...f, ...j, profile: { ...f.profile, ...j.profile }, set: looks({ ...f.set, look: 0, ...j.set }) }; } } catch { /* dữ liệu hỏng thì bắt đầu lại */ }
  return fresh();
}
let state: State = load(); const subs = new Set<() => void>(); let timer = 0;
export const getState = () => state;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* bộ nhớ đầy hoặc bị chặn */ } };
export function update(fn: (s: State) => State | void) {
  const draft = { ...state }; const r = fn(draft); state = (r as State) || draft;
  subs.forEach((f) => f()); clearTimeout(timer); timer = window.setTimeout(save, 150);
}
window.addEventListener('pagehide', save); window.addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) { state = load(); subs.forEach((f) => f()); } });
export const useStore = <T,>(sel: (s: State) => T): T => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => sel(state));
export function importState(txt: string) { const j = JSON.parse(txt); if (j?.v !== 1 || !j.profile) throw new Error('Tệp không đúng định dạng'); const f = fresh(); state = { ...f, ...j, profile: { ...f.profile, ...j.profile }, set: looks({ ...f.set, look: 0, ...j.set }) }; save(); subs.forEach((x) => x()); }
export function resetAll() { state = fresh(); save(); subs.forEach((f) => f()); }

const today = (s: State): DayLog => { const d = dayStr(); const cur = s.log[d] || { sec: 0, n: 0, ok: 0, units: [], rev: 0, speak: 0 }; const c = { ...cur }; s.log = { ...s.log, [d]: c }; return c; };
export const logTime = (sec: number) => update((s) => { today(s).sec += sec; });
export const logSpeak = () => update((s) => { today(s).speak++; });
/** ghi một câu trả lời: kỹ năng nào, đúng hay sai */
export function logAnswer(skill: string, ok: boolean, sounds: string[] = [], hint = false) {
  update((s) => {
    const t = today(s); t.n++; if (ok) t.ok++;
    const [a0, n0, h0] = t.sk?.[skill] || [0, 0, 0]; t.sk = { ...t.sk, [skill]: [a0 + (ok && !hint ? 1 : 0), n0 + 1, h0 + (hint ? 1 : 0)] };
    const bump = (m: Record<string, [number, number]>, k: string) => { const [a, b] = m[k] || [0, 0]; // trọng số giảm dần: kết quả gần đây quan trọng hơn
      m[k] = [+(a * 0.96 + (ok ? (hint ? 0.5 : 1) : 0)).toFixed(3), +(b * 0.96 + 1).toFixed(3)]; };
    s.skill = { ...s.skill }; bump(s.skill, skill);
    if (sounds.length) { s.sound = { ...s.sound }; sounds.forEach((k) => bump(s.sound, k)); }
  });
}
export const logSound = (k: string, ok: boolean) => update((s) => { const [a, b] = s.sound[k] || [0, 0]; s.sound = { ...s.sound, [k]: [+(a * 0.93 + (ok ? 1 : 0)).toFixed(3), +(b * 0.93 + 1).toFixed(3)] }; });
export function logMistake(m: Omit<Mistake, 'day'>) { update((s) => { const old = s.wrong.find((x) => x.id === m.id); s.wrong = [{ ...m, day: dayStr(), n: (old?.n || 0) + 1 }, ...s.wrong.filter((x) => x.id !== m.id)].slice(0, 300); }); }
export function finishUnit(id: string, score?: number) {
  update((s) => { const old = s.units[id]; s.units = { ...s.units, [id]: { day: old?.day || dayStr(), score: Math.max(score ?? 0, old?.score ?? 0) || score } }; const t = today(s); if (!t.units.includes(id)) t.units = [...t.units, id];
    if (s.plan) s.plan = { ...s.plan, tasks: s.plan.tasks.map((k) => (k.unit === id ? { ...k, done: true } : k)) }; });
}
/** ghi bằng chứng cho một nhiệm vụ; lần sau cách ít nhất 2 ngày mà vẫn tự làm được thì lên mức 4 */
export function logProof(id: string, ok: boolean, hint: boolean, last: string) {
  update((s) => { const o = s.nv[id], d = dayStr(); let st: Proof['st'] = !ok ? 1 : hint ? 2 : 3; if (st === 3 && o && o.st >= 3 && diffDays(o.first, d) >= 2) st = 4;
    const first = o && o.st >= 3 ? o.first : d; s.nv = { ...s.nv, [id]: { st: Math.max(st, o?.st || 1) as Proof['st'], day: d, first, last: last || o?.last || '' } }; });
}
/** hẹn kiểm tra lại: tự làm được thì giãn 3, 7, 16, 35 ngày; cần gợi ý thì 1–2 ngày */
export function scheduleAgain(id: string, ok: boolean, hint: boolean) {
  update((s) => { const o = s.again.find((x) => x.id === id); const n = ok && !hint ? (o?.n || 0) + 1 : 0; const gap = n ? [3, 7, 16, 35][Math.min(n - 1, 3)] : ok ? 2 : 1; const rest = s.again.filter((x) => x.id !== id); s.again = n > 4 ? rest : [...rest, { id, due: addDays(dayStr(), gap), n }]; });
}
/** lưu một lượt nghe & nói, giữ 20 lượt gần nhất mỗi tình huống */
export function logLab(id: string, r: Omit<LabRun, 'd' | 'week'>, redo = false) {
  update((s) => { const old = redo ? (s.lab[id] || []).slice(0, -1) : s.lab[id] || [], d = dayStr(); const good = (x: LabRun) => x.hear === 2 && x.own === 2; const first = old.find(good); const week = !!first && diffDays(first.d, d) >= 7 && good(r as LabRun) && !r.aid;
    s.lab = { ...s.lab, [id]: [...old, { ...r, d, ...(week ? { week } : {}) }].slice(-20) }; });
}
export const logTopic = (id: string, r: Omit<TopicRun, 'd'>) => update((s) => { s.topic = { ...s.topic, [id]: [...(s.topic[id] || []), { ...r, d: dayStr() }].slice(-20) }; });
export const logMisread = () => update((s) => { s.misread = (s.misread || 0) + 1; });
export const logWrite = (c: string, miss: number) => update((s) => { const o = s.hw[c]; s.hw = { ...s.hw, [c]: { n: (o?.n || 0) + 1, best: Math.min(miss, o?.best ?? 99), day: dayStr() } }; });
export const addAsk = (text: string, where: string) => update((s) => { if (!s.asks.some((a) => a.text === text && !a.done)) s.asks = [{ id: Date.now().toString(36), text, where, note: '', day: dayStr() }, ...s.asks].slice(0, 200); });
export const saveSent = (zh: string, vi: string) => update((s) => { s.saved = s.saved.some((x) => x[0] === zh) ? s.saved.filter((x) => x[0] !== zh) : [[zh, vi] as [string, string], ...s.saved].slice(0, 300); });
/** tự phát tiếng khi mở câu mới, trừ khi người học đang ở chế độ yên lặng */
export const autoplayOn = () => state.set.autoplay && !state.profile.quiet;
export const finishTask = (id: string) => update((s) => { if (s.plan) s.plan = { ...s.plan, tasks: s.plan.tasks.map((k) => (k.id === id ? { ...k, done: true } : k)) }; });
export const acc = (x?: [number, number]) => (x && x[1] ? x[0] / x[1] : null);
/** số ngày học liên tiếp, bỏ qua ngày nghỉ đã chọn */
export function streak(s: State): number {
  let d = dayStr(), n = 0; const did = (k: string) => { const l = s.log[k]; return !!l && (l.n > 0 || l.units.length > 0); };
  if (!did(d)) d = addDays(d, -1);
  for (let i = 0; i < 1000; i++) { if (did(d)) n++; else if (s.profile.days.includes(parseDay(d).getDay())) break; d = addDays(d, -1); }
  return n;
}
export type { Card };
