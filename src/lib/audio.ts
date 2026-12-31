import { BASE } from './data';
import { audioKey, plain } from './text';
/** Phát âm thanh: ưu tiên tệp thu sẵn, thiếu tệp thì dùng giọng đọc của trình duyệt. */
const REMOTE = 'https://raw.githubusercontent.com/hugolpz/audio-cmn/master/24k-abr/hsk/';
let rate = 1; export const setRate = (r: number) => { rate = r; };
let cur: HTMLAudioElement | null = null; let token = 0;
export function stop() { token++; if (cur) { cur.pause(); cur = null; } if ('speechSynthesis' in window) speechSynthesis.cancel(); }
function playUrl(url: string, r: number, my: number): Promise<boolean> {
  return new Promise((res) => {
    const a = new Audio(url); cur = a; a.playbackRate = r; (a as any).preservesPitch = true;
    a.onended = () => res(true); a.onerror = () => res(false);
    a.onpause = () => { if (my !== token) res(true); };
    a.play().catch((e) => res(e?.name === 'NotAllowedError' || e?.name === 'AbortError'));
  });
}
function tts(zh: string, r: number): Promise<void> {
  return new Promise((res) => {
    if (!('speechSynthesis' in window)) return res();
    const u = new SpeechSynthesisUtterance(zh); u.lang = 'zh-CN'; u.rate = 0.85 * r; const v = speechSynthesis.getVoices().find((x) => /zh[-_]CN/i.test(x.lang)); if (v) u.voice = v;
    u.onend = () => res(); u.onerror = () => res(); setTimeout(res, 1500 + zh.length * 700); speechSynthesis.speak(u);
  });
}
async function run(urls: string[], zh: string, r?: number) {
  stop(); const my = token; const k = r ?? rate;
  for (const u of urls) { if (await playUrl(u, k, my)) return; if (my !== token) return; }
  if (zh) await tts(zh, k);
}
export const sylUrl = (s: string) => `${BASE}audio/syl/${s.toLowerCase().replace(/^(.+[^e])r(\d)$/, '$1$2')}.mp3`;
export const playSyl = (s: string, r?: number) => run([sylUrl(s)], '', r);
export const wordUrl = (zh: string, p: string[]) => {
  if (p.length === 1 && !/[^e]r\d$/.test(p[0])) return sylUrl(p[0]);
  return `${BASE}audio/w/${p.join('-').toLowerCase()}_${[...zh].map((c) => c.codePointAt(0)!.toString(16)).join('-')}.mp3`;
};
export const playWord = (zh: string, p: string[], lv = 1, r?: number) => run(lv <= 3 ? [wordUrl(zh, p)] : p.length === 1 ? [sylUrl(p[0])] : [REMOTE + 'cmn-' + encodeURIComponent(zh) + '.mp3'], zh, r);
export const sentUrl = (enc: string, role?: string) => `${BASE}audio/s/${audioKey(plain(enc), role).key}.mp3`;
export const playSent = (enc: string, role?: string, r?: number) => run([sentUrl(enc, role)], plain(enc), r);
export async function playSeq(items: [string, string | undefined][], onStep?: (i: number) => void, gap = 350, slow?: number, echo = false) {
  stop(); let my = token;
  for (let i = 0; i < items.length; i++) { onStep?.(i); const [e, r] = items[i]; const at = performance.now(); const ok = await playUrl(sentUrl(e, r), slow ?? rate, my); if (my !== token) return false; if (!ok) { await tts(plain(e), rate); if (my !== token) return false; } await new Promise((s) => setTimeout(s, echo ? (performance.now() - at) * 1.15 + 600 : gap)); if (my !== token) return false; }
  return true;
}
/** Phát lần lượt vài tệp (mẫu, giọng người học). Dùng chung bộ điều khiển với mọi nút nghe: bấm nút khác là chuỗi này dừng hẳn. */
export function playFiles(urls: string[], onStep: (i: number) => void, gap = 300) {
  stop(); const my = token;
  (async () => { for (let i = 0; i < urls.length; i++) { if (i) { await new Promise((s) => setTimeout(s, gap)); if (my !== token) break; } onStep(i); await playUrl(urls[i], urls[i].startsWith('blob:') ? 1 : rate, my); if (my !== token) break; } onStep(-1); })();
  return () => { if (my === token) stop(); };
}
let ctx: AudioContext | null = null;
export const audioCtx = () => (ctx ||= new (window.AudioContext || (window as any).webkitAudioContext)());
/** tiếng báo đúng / sai nhẹ */
let sfx = true; export const setSfx = (b: boolean) => { sfx = b; };
export function ding(ok: boolean) {
  if (!sfx) return; try { const c = audioCtx(); const t = c.currentTime; (ok ? [659, 988] : [330, 262]).forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + i * 0.09); g.gain.linearRampToValueAtTime(ok ? 0.07 : 0.05, t + i * 0.09 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.09 + 0.22); o.connect(g).connect(c.destination); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.25); }); } catch { /* không có âm thanh cũng không sao */ }
}
