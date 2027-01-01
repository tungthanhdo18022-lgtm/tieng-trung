import { BASE, FREE, LAB, SCENES, TOPICS, lessonOf, wordsOf } from './data';
import { STARTER } from '../content/starter';
import { decode } from './text';
import { sentUrl, sylUrl, wordUrl } from './audio';
/** Tải trước giọng đọc và nét chữ để học khi không có mạng. */
const MEDIA = 'han-media-v1';
export const canOffline = () => 'caches' in window && 'serviceWorker' in navigator;
export function lessonFiles(id: string): string[] {
  const s = new Set<string>(); const word = (zh: string, p: string[]) => s.add(wordUrl(zh, p)); const stroke = (z: string) => { for (const c of z) if (/[\u3400-\u9fff]/.test(c)) s.add(`${BASE}strokes/${c.codePointAt(0)!.toString(16)}.json`); };
  const sent = (z: string, r?: string) => { s.add(sentUrl(z, r)); for (const k of decode(z)) if (k.p.length) word(k.t, k.p); };
  const S = STARTER.find((x) => x.id === id); if (S) for (const m of JSON.stringify(S).matchAll(/"([a-zü]+[1-5])"/g)) s.add(sylUrl(m[1]));
  for (const w of wordsOf(id)) { word(w.zh, w.p.split('.')); sent(w.ex); stroke(w.zh); }
  const L = lessonOf(id); if (L) { L.dialogue.forEach(([r, z]) => sent(z, r)); L.guide.forEach((g) => g.ex.forEach(([z]) => sent(z))); L.grammar.forEach((g) => { [...g.ex, ...(g.forms.filter(Boolean) as [string, string][])].forEach(([z]) => sent(z)); g.drills.forEach((d) => sent(d.zh)); }); L.quiz.forEach((q) => sent(q.full)); L.chars.forEach(([c]) => stroke(c)); }
  FREE.filter((f) => f.l === id).forEach((f) => sent(f.zh)); SCENES.filter((c) => c.l === id).forEach((c) => c.turns.forEach((t) => { sent(t.say, t.r); sent(t.zh); }));
  LAB.filter((x) => x.l === id).forEach((x) => { x.f.forEach((f) => { sent(f.s, 'L'); s.add(sentUrl(f.s, 'M')); f.u.forEach((u, i) => { s.add(sentUrl(u, 'L')); s.add(sentUrl(f.u.slice(i).join(' '), 'L')); }); }); s.add(sentUrl(x.cue[0], 'M')); [x.swap.zh, x.role.zh].forEach((z) => s.add(sentUrl(z, 'L'))); });
  TOPICS.filter((x) => x.l === id).forEach((x) => { [x.zh, x.alt[0], x.noisy.zh, x.noisy.yes[0], x.noisy.fix[0], ...x.noisy.u, ...x.say.map((y) => y.r)].forEach((z) => s.add(sentUrl(z, 'L'))); [x.noisy.q, ...x.say.map((y) => y.zh)].forEach((z) => s.add(sentUrl(z, 'M'))); });
  return [...s];
}
export async function download(ids: string[], onStep: (done: number, all: number) => void): Promise<number> {
  const c = await caches.open(MEDIA); const files = [...new Set(ids.flatMap(lessonFiles))]; let done = 0, bad = 0; const q = [...files];
  await Promise.all(Array.from({ length: 6 }, async () => { for (let u = q.pop(); u; u = q.pop()) { try { if (!(await c.match(u))) { const r = await fetch(u); if (r.ok) await c.put(u, r); else bad++; } } catch { bad++; } onStep(++done, files.length); } }));
  return bad;
}
export async function isDownloaded(id: string) { if (!canOffline()) return false; const c = await caches.open(MEDIA); const f = lessonFiles(id); for (const u of [f[0], f[f.length >> 1], f.at(-1)!]) if (u && !(await c.match(u))) return false; return f.length > 0; }
export const clearDownloads = () => caches.delete(MEDIA);
export async function mediaCount() { if (!canOffline()) return 0; return (await (await caches.open(MEDIA)).keys()).length; }
export function registerSw() { if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register(`${BASE}sw.js`).catch(() => { /* trình duyệt chặn */ }); }
