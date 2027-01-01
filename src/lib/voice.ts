import { BASE } from './data';
import { audioCtx } from './audio';
// @ts-ignore phần lõi viết bằng .mjs để kiểm thử được trong Node
import * as A from './asr-core.mjs';
import { flow, gaps, leaked, splitBy, type Flow } from './flow';
export type SylScore = { syl: string; i: string; f: string; t: number; er: boolean; si: number; sf: number; st: number; hi: string; hf: string; ht: number; from: number; to: number; score: number };
export type Result = { ok: boolean; why: string; syl: SylScore[]; total: number };
export type Pitch = { f0: Float32Array; st: (number | null)[] };
let model: Promise<any> | null = null;
export const loadVoice = () => (model ||= fetch(`${BASE}data/voice.bin`).then((r) => { if (!r.ok) throw new Error('Không tải được bộ chấm phát âm'); return r.arrayBuffer(); }).then(A.loadModel).catch((e) => { model = null; throw e; }));
export const splitSyl: (s: string) => { i: string; f: string; t: number; er: boolean } = A.splitSyl;
async function to16k(buf: AudioBuffer): Promise<Float32Array> {
  const o = new OfflineAudioContext(1, Math.max(1, Math.ceil(buf.duration * 16000)), 16000); const s = o.createBufferSource(); s.buffer = buf; s.connect(o.destination); s.start(); return (await o.startRendering()).getChannelData(0);
}
const waves = new Map<string, Promise<Float32Array>>();
const wave = (url: string) => { if (!waves.has(url)) waves.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(); return r.arrayBuffer(); }).then((b) => audioCtx().decodeAudioData(b)).then(to16k)); return waves.get(url)!; };
/** nhận xét nhịp nói so với bản mẫu; along: thu trong lúc mẫu đang phát */
export async function judgeFlow(x: Float32Array, me: Result, syls: string[], url: string, sizes: number[], names: string[], along: boolean): Promise<Flow> {
  const r = await wave(url).catch(() => null); if (r && along && leaked(x, r)) return { k: 'leak', unit: -1, txt: 'Giọng mẫu lọt vào micro nên nhận xét không đáng tin. Đeo tai nghe rồi thu lại.' };
  const M = await loadVoice(); const y = A.trim(x) as Float32Array, t = r && (A.trim(r) as Float32Array | null); const k = t ? A.score(M, t, syls) : null; return flow(me.syl, k?.ok ? k.syl : null, gaps(y), sizes, names, splitBy((p, z) => { const q = A.trim(p) as Float32Array | null, v = q && (A.score(M, q, z) as any); return v?.ok ? v.syl.reduce((n: number, e: { score: number }) => n + e.score, 0) / z.length : 0; }, y, syls));
}
const refs = new Map<string, Promise<Pitch>>();
/** đường cao độ của bản mẫu */
export function refPitch(url: string): Promise<Pitch> {
  if (!refs.has(url)) refs.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(); return r.arrayBuffer(); }).then((b) => audioCtx().decodeAudioData(b)).then(to16k).then((x) => A.pitch(A.trim(x) || x)).catch(() => ({ f0: new Float32Array(0), st: [] })));
  return refs.get(url)!;
}
export type Rec = { stop: () => void; cancel: () => void; done: Promise<{ x: Float32Array; url: string } | null> };
/** Thu âm; tự dừng khi im lặng ~0,9 giây sau khi nói, tối đa `max` giây */
export async function record(max: number, onLevel: (v: number) => void): Promise<Rec> {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('nomic');
  const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
  const c = audioCtx(); await c.resume(); const src = c.createMediaStreamSource(stream), an = c.createAnalyser(); an.fftSize = 1024; src.connect(an);
  const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find((t) => (window as any).MediaRecorder?.isTypeSupported?.(t)); const mr = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
  const parts: Blob[] = []; mr.ondataavailable = (e) => e.data.size && parts.push(e.data); let cancelled = false, raf = 0; const d = new Float32Array(1024); const t0 = performance.now(); let spoke = 0, quiet = 0, floor = 0.01;
  const end = () => { if (mr.state !== 'inactive') mr.stop(); };
  const tick = () => { an.getFloatTimeDomainData(d); let e = 0; for (const v of d) e += v * v; e = Math.sqrt(e / d.length); const now = performance.now(); onLevel(Math.min(1, e * 7)); if (now - t0 < 250) floor = Math.max(0.006, Math.min(0.03, e * 1.6)); const loud = e > Math.max(0.014, floor * 1.8); if (loud) { spoke = spoke || now; quiet = 0; } else if (spoke && !quiet) quiet = now; if ((quiet && now - quiet > 900) || now - t0 > max * 1000 || (!spoke && now - t0 > 6000)) return end(); raf = requestAnimationFrame(tick); };
  mr.start(100); raf = requestAnimationFrame(tick);
  const done = new Promise<{ x: Float32Array; url: string } | null>((res) => { mr.onstop = async () => { cancelAnimationFrame(raf); stream.getTracks().forEach((t) => t.stop()); src.disconnect(); onLevel(0); if (cancelled || !parts.length) return res(null); try { const b = new Blob(parts, { type: mr.mimeType }); const x = await to16k(await c.decodeAudioData(await b.arrayBuffer())); res({ x, url: URL.createObjectURL(b) }); } catch { res(null); } }; });
  return { stop: end, cancel: () => { cancelled = true; end(); }, done };
}
export async function judge(x: Float32Array, syls: string[]): Promise<{ r: Result; pitch: Pitch } | null> {
  const M = await loadVoice(); const y = A.trim(x); if (!y) return null; await new Promise((s) => setTimeout(s, 20)); return { r: { total: 0, ...A.score(M, y, syls) } as Result, pitch: A.pitch(y) };
}
