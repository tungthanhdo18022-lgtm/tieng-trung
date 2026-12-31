// Bộ chấm phát âm chạy hoàn toàn trong trình duyệt (không gửi giọng nói đi đâu).
// Mạng tích chập nhỏ + CTC: một nhánh nhận thanh mẫu/vận mẫu, một nhánh nhận thanh điệu.
const SR = 16000;
export const INI = ['b', 'p', 'm', 'f', 'd', 't', 'n', 'l', 'g', 'k', 'h', 'j', 'q', 'x', 'zh', 'ch', 'sh', 'r', 'z', 'c', 's'];
export const FIN = ['a', 'o', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'er', 'i', 'ii', 'iii', 'ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing', 'iong', 'u', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang', 'ueng', 'v', 've', 'van', 'vn'];
const PI = {}; ['_', ...INI, ...FIN.map((f) => 'F' + f)].forEach((p, i) => { PI[p] = i; });
const YW = { yi: 'i', ya: 'ia', ye: 'ie', yao: 'iao', you: 'iu', yan: 'ian', yin: 'in', yang: 'iang', ying: 'ing', yong: 'iong', wu: 'u', wa: 'ua', wo: 'uo', wai: 'uai', wei: 'ui', wan: 'uan', wen: 'un', wang: 'uang', weng: 'ueng', yu: 'v', yue: 've', yuan: 'van', yun: 'vn', yo: 'o' };
/** "zhuang1" -> {i:'zh', f:'uang', t:1, er:false} */
export function splitSyl(syl) {
  let s = syl.slice(0, -1).toLowerCase(); const t = +syl.slice(-1); let er = false;
  if (/[^e]r$/.test(s) || (s.length > 2 && /er$/.test(s) && s !== 'er')) { s = s.slice(0, -1); er = true; }
  if (YW[s]) return { i: '', f: YW[s], t, er };
  const i = ['zh', 'ch', 'sh', ...INI].find((x) => s.startsWith(x)) || ''; let f = s.slice(i.length);
  if ('jqx'.includes(i) && i && f[0] === 'u') f = 'v' + f.slice(1);
  if (f === 'i') f = ['z', 'c', 's'].includes(i) ? 'ii' : ['zh', 'ch', 'sh', 'r'].includes(i) ? 'iii' : 'i';
  if ((i === 'n' || i === 'l') && f === 'ue') f = 've'; if (f === 'ven') f = 'vn';
  return { i, f, t, er };
}
// ---------- đặc trưng ----------
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, a = (-2 * Math.PI) / len; const c = new Float64Array(h), s = new Float64Array(h); for (let k = 0; k < h; k++) { c[k] = Math.cos(a * k); s[k] = Math.sin(a * k); }
    for (let i = 0; i < n; i += len) for (let k = 0; k < h; k++) { const p = i + k, q = p + h, xr = re[q] * c[k] - im[q] * s[k], xi = re[q] * s[k] + im[q] * c[k]; re[q] = re[p] - xr; im[q] = im[p] - xi; re[p] += xr; im[p] += xi; }
  }
}
let FB = null;
function melfb(n = 40, nfft = 512, lo = 60, hi = 7600) {
  const m = (f) => 2595 * Math.log10(1 + f / 700), im = (x) => 700 * (10 ** (x / 2595) - 1); const p = []; for (let i = 0; i < n + 2; i++) p.push(im(m(lo) + ((m(hi) - m(lo)) * i) / (n + 1)));
  return p.slice(0, n).map((_, i) => { const w = []; for (let k = 0; k <= nfft / 2; k++) { const f = (k * SR) / nfft; const v = Math.max(0, Math.min((f - p[i]) / (p[i + 1] - p[i]), (p[i + 2] - f) / (p[i + 2] - p[i + 1]))); if (v > 0) w.push([k, v]); } return w; });
}
const hann = (n) => Float64Array.from({ length: n }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n));
const W1 = hann(400), W2 = hann(1024);
/** x: Float32Array 16 kHz -> {T, d: 104 kênh × T} */
export function feats(x) {
  FB ||= melfb(); const T = Math.floor(x.length / 160) + 1, d = new Float32Array(104 * T); let ma = -1e9, mb = -1e9;
  const re = new Float64Array(512), im = new Float64Array(512), r2 = new Float64Array(1024), i2 = new Float64Array(1024);
  for (let t = 0; t < T; t++) {
    const c = t * 160; re.fill(0); im.fill(0); // cửa sổ 400 đặt giữa khung 512 giống torch.stft
    for (let k = 0; k < 400; k++) { const j = c - 256 + 56 + k; if (j >= 0 && j < x.length) re[56 + k] = x[j] * W1[k]; } fft(re, im);
    for (let b = 0; b < 40; b++) { let s = 0; for (const [k, w] of FB[b]) s += w * (re[k] * re[k] + im[k] * im[k]); const v = Math.log10(s + 1e-9); d[b * T + t] = v; if (v > ma) ma = v; }
    i2.fill(0); for (let k = 0; k < 1024; k++) { const j = c - 512 + k; r2[k] = j >= 0 && j < x.length ? x[j] * W2[k] : 0; } fft(r2, i2);
    for (let b = 0; b < 64; b++) { const k = b + 4, v = Math.log10(r2[k] * r2[k] + i2[k] * i2[k] + 1e-9); d[(40 + b) * T + t] = v; if (v > mb) mb = v; }
  }
  for (let b = 0; b < 104; b++) { const m = b < 40 ? ma : mb; for (let t = 0; t < T; t++) { const i = b * T + t; d[i] = Math.max(-5, d[i] - m) / 2.5 + 1; } }
  return { T, d };
}
// ---------- mạng ----------
export function loadModel(buf) {
  const dv = new DataView(buf), n = dv.getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); const at = 4 + n;
  const conv = (c) => { const q = new Int8Array(buf, at + c.w, c.out * c.in * c.k), W = new Float32Array(q.length); const sc = new Float32Array(buf.slice(at + c.s, at + c.s + 4 * c.out)), b = new Float32Array(buf.slice(at + c.b, at + c.b + 4 * c.out)); const m = c.in * c.k; for (let o = 0; o < c.out; o++) for (let j = 0; j < m; j++) W[o * m + j] = q[o * m + j] * sc[o]; return { ...c, W, B: b }; };
  return { p: head.p.map(conv), t: head.t.map(conv) };
}
function conv1d(c, x, T) {
  const st = c.st || 1, dl = c.dl || 1, pad = ((c.k - 1) / 2) * dl, O = Math.floor((T - 1) / st) + 1, y = new Float32Array(c.out * O);
  // dời bước nhảy ra trước để vòng trong cùng chạy liền mạch
  const cols = []; for (let i = 0; i < c.in; i++) for (let k = 0; k < c.k; k++) { if (st === 1) { cols.push(null); continue; } const v = new Float32Array(O); for (let t = 0; t < O; t++) { const j = t * st - pad + k * dl; if (j >= 0 && j < T) v[t] = x[i * T + j]; } cols.push(v); }
  for (let o = 0; o < c.out; o++) {
    const y0 = o * O; for (let t = 0; t < O; t++) y[y0 + t] = c.B[o];
    for (let i = 0; i < c.in; i++) for (let k = 0; k < c.k; k++) {
      const w = c.W[(o * c.in + i) * c.k + k]; if (w === 0) continue;
      if (st === 1) { const s = k * dl - pad, a = Math.max(0, -s), b = Math.min(O, T - s), x0 = i * T + s; for (let t = a; t < b; t++) y[y0 + t] += w * x[x0 + t]; }
      else { const v = cols[i * c.k + k]; for (let t = 0; t < O; t++) y[y0 + t] += w * v[t]; }
    }
  }
  return { y, O };
}
function trunk(L, x, T) {
  let r = conv1d(L[0], x, T), h = r.y; const O = r.O; for (let i = 0; i < h.length; i++) if (h[i] < 0) h[i] = 0;
  for (let l = 1; l < L.length - 1; l++) { const y = conv1d(L[l], h, O).y; for (let i = 0; i < h.length; i++) if (y[i] > 0) h[i] += y[i]; }
  const z = conv1d(L[L.length - 1], h, O).y, V = L[L.length - 1].out, lp = new Float32Array(V * O);
  for (let t = 0; t < O; t++) { let m = -1e9; for (let v = 0; v < V; v++) m = Math.max(m, z[v * O + t]); let s = 0; for (let v = 0; v < V; v++) s += Math.exp(z[v * O + t] - m); s = Math.log(s) + m; for (let v = 0; v < V; v++) lp[v * O + t] = z[v * O + t] - s; }
  return { lp, T: O, V };
}
export function infer(M, x) { const f = feats(x); return { p: trunk(M.p, f.d, f.T), t: trunk(M.t, f.d, f.T) }; }
const LA = (a, b) => (a < b ? b + Math.log1p(Math.exp(a - b)) : a === -Infinity ? a : a + Math.log1p(Math.exp(b - a)));
/** log xác suất CTC của chuỗi nhãn */
export function ctcLL(m, y) {
  const S = 2 * y.length + 1, { lp, T } = m; let a = new Float64Array(S).fill(-Infinity); a[0] = lp[0]; if (S > 1) a[1] = lp[y[0] * T];
  for (let t = 1; t < T; t++) { const b = new Float64Array(S).fill(-Infinity); for (let s = Math.max(0, S - 2 * (T - t)); s < Math.min(S, 2 * t + 2); s++) { let v = a[s]; if (s > 0) v = LA(v, a[s - 1]); if (s > 1 && s % 2 && y[(s - 1) / 2] !== y[(s - 3) / 2]) v = LA(v, a[s - 2]); b[s] = v + (s % 2 ? lp[y[(s - 1) / 2] * T + t] : lp[t]); } a = b; }
  return S > 1 ? LA(a[S - 1], a[S - 2]) : a[0];
}
export function greedy(m) { const o = []; let pv = 0, ll = 0; for (let t = 0; t < m.T; t++) { let b = 0; for (let v = 1; v < m.V; v++) if (m.lp[v * m.T + t] > m.lp[b * m.T + t]) b = v; ll += m.lp[b * m.T + t]; if (b !== pv && b) o.push(b); pv = b; } return { y: o, ll }; }
/** căn khung thời gian cho từng nhãn (Viterbi) */
export function align(m, y) {
  const S = 2 * y.length + 1, { lp, T } = m, bp = []; let a = new Float64Array(S).fill(-Infinity); a[0] = lp[0]; if (S > 1) a[1] = lp[y[0] * T];
  for (let t = 1; t < T; t++) { const b = new Float64Array(S).fill(-Infinity), p = new Int16Array(S); for (let s = 0; s < S; s++) { let v = a[s], q = s; if (s > 0 && a[s - 1] > v) { v = a[s - 1]; q = s - 1; } if (s > 1 && s % 2 && y[(s - 1) / 2] !== y[(s - 3) / 2] && a[s - 2] > v) { v = a[s - 2]; q = s - 2; } b[s] = v + (s % 2 ? lp[y[(s - 1) / 2] * T + t] : lp[t]); p[s] = q; } bp.push(p); a = b; }
  let s = S > 1 && a[S - 2] > a[S - 1] ? S - 2 : S - 1; const st = [s]; for (let t = T - 2; t >= 0; t--) { s = bp[t][s]; st.push(s); } st.reverse();
  return y.map((_, i) => { const f = st.indexOf(2 * i + 1), l = st.lastIndexOf(2 * i + 1); return [f, l]; });
}
const ph = (s) => (s.i ? [PI[s.i], PI['F' + s.f]] : [PI['F' + s.f]]);
// Tham số hiệu chỉnh, đo trên giọng người thật không dùng khi huấn luyện (xem tests/asr.test.mjs)
export const CAL = { i: { m: 5.12, k: 0.334 }, f: { m: 4.74, k: 0.317 }, n: { m: 4.47, k: 0.228 }, t: { m: 3.47, k: 0.401 } };
/** hai vần chỉ khác nhau đuôi n / ng: tai máy còn yếu nên có mức hiệu chỉnh riêng */
export const twin = (a, b) => a !== b && (a + 'g' === b || b + 'g' === a);
const conf = (d, c) => Math.round(100 / (1 + Math.exp(-(d + c.m) * c.k * 1.6)));
/** Chấm một câu. syls: ['ni2','hao3'] (thanh đã biến điệu). */
export function score(M, x, syls) {
  const o = infer(M, x), S = syls.map(splitSyl); const P = S.map(ph), all = P.flat(), T = S.map((s) => s.t);
  if (o.p.T < all.length + 2) return { ok: false, why: 'short', syl: [] };
  const L0 = ctcLL(o.p, all), G = greedy(o.p), t0 = ctcLL(o.t, T), al = align(o.p, all);
  const out = []; let pos = 0;
  S.forEach((s, j) => {
    const rep = (arr) => { const y = []; P.forEach((p, k) => y.push(...(k === j ? arr : p))); return ctcLL(o.p, y); };
    const fi = PI['F' + s.f]; let bi = { v: -Infinity, id: '' }, bf = { v: -Infinity, id: '' }, bn = { v: -Infinity, id: '' }, bt = { v: -Infinity, id: 0 };
    for (const i of ['', ...INI]) if (i !== s.i) { const v = rep(i ? [PI[i], fi] : [fi]); if (v > bi.v) bi = { v, id: i }; }
    for (const f of FIN) if (f !== s.f && f !== 'ueng') { const v = rep(s.i ? [PI[s.i], PI['F' + f]] : [PI['F' + f]]); if (twin(f, s.f)) bn = { v, id: f }; else if (v > bf.v) bf = { v, id: f }; }
    for (let t = 1; t <= 5; t++) if (t !== s.t) { const y = [...T]; y[j] = t; const v = ctcLL(o.t, y) - (t === 5 ? 1 : 0); if (v > bt.v) bt = { v, id: t }; }
    const di = L0 - bi.v, df = s.er ? Math.max(1, L0 - bf.v) : L0 - bf.v, dn = s.er || !bn.id ? 99 : L0 - bn.v, dt = s.t === 5 ? Math.max(t0 - bt.v, -0.5) : t0 - bt.v;
    const si = s.i ? conf(di, CAL.i) : 100, sv = conf(df, CAL.f), sn = conf(dn, CAL.n), sf = Math.min(sv, sn), st = conf(dt, CAL.t); const n = P[j].length, a = al[pos][0], b = al[pos + n - 1][1]; pos += n;
    out.push({ syl: syls[j], ...s, si, sf, st, hi: bi.id, hf: sn < sv ? bn.id : bf.id, ht: bt.id, di, df, dn, dt, from: a * 0.02, to: (b + 1) * 0.02, score: Math.round(s.i ? si * 0.3 + sf * 0.33 + st * 0.37 : sf * 0.5 + st * 0.5) });
  });
  const far = (G.ll - L0) / all.length;
  return { ok: far < 9, why: far >= 9 ? 'far' : '', far, syl: out, total: Math.round(out.reduce((a, s) => a + s.score, 0) / out.length) };
}
/** Đường cao độ (nửa cung so với giọng trung bình của người nói), mỗi khung 10 ms, 0 = không có thanh */
export function pitch(x) {
  const N = 400, maxL = 266, minL = 32, T = Math.floor((x.length - N - maxL) / 160); if (T < 3) return { f0: new Float32Array(0), st: [] };
  const f0 = new Float32Array(T); let mx = 0; const en = new Float32Array(T);
  for (let t = 0; t < T; t++) { let e = 0; for (let i = 0; i < N; i++) e += x[t * 160 + i] ** 2; en[t] = e; mx = Math.max(mx, e); }
  for (let t = 0; t < T; t++) {
    if (en[t] < mx * 0.004) continue; const s = t * 160, d = new Float32Array(maxL + 1); let run = 0, best = 0;
    for (let L = 1; L <= maxL; L++) { let v = 0; for (let i = 0; i < N; i += 2) { const q = x[s + i] - x[s + i + L]; v += q * q; } run += v; d[L] = run ? (v * L) / run : 1; }
    for (let L = minL; L <= maxL; L++) if (d[L] < 0.17) { while (L + 1 <= maxL && d[L + 1] < d[L]) L++; best = L; break; }
    if (!best) { let m = 1; for (let L = minL; L <= maxL; L++) if (d[L] < m) { m = d[L]; best = L; } if (m > 0.3) best = 0; }
    // giọng đổi cao độ nhanh (thanh 4) làm sóng kém tuần hoàn: bám theo khung trước nếu còn đủ to
    if (!best && t && f0[t - 1] && en[t] > mx * 0.02) { const pl = SR / f0[t - 1]; let m = 0.66; for (let L = Math.max(minL, Math.round(pl * 0.88)); L <= Math.min(maxL, Math.round(pl * 1.22)); L++) if (d[L] < m) { m = d[L]; best = L; } }
    if (best) { const a = d[best - 1] ?? d[best], b = d[best], c = d[best + 1] ?? b, sh = a - 2 * b + c ? (a - c) / (2 * (a - 2 * b + c)) : 0; f0[t] = SR / (best + Math.max(-1, Math.min(1, sh))); }
  }
  // lọc trung vị, bỏ nhảy quãng tám
  const g = f0.map((v, i) => { if (!v) return 0; const w = [...f0.slice(Math.max(0, i - 3), i + 4)].filter(Boolean).sort((a, b) => a - b); const m = w[w.length >> 1]; return w.length < 3 ? 0 : v > m * 1.5 || v < m / 1.5 ? m : v; });
  const v = [...g].filter(Boolean).sort((a, b) => a - b); if (v.length < 4) return { f0: g, st: [] }; const med = v[v.length >> 1];
  return { f0: g, st: [...g].map((q) => (q ? 12 * Math.log2(q / med) : null)) };
}
/** cắt khoảng lặng hai đầu; trả về null nếu gần như không có tiếng */
export function trim(x) {
  const W = 320, E = []; for (let i = 0; i + W <= x.length; i += W) { let e = 0; for (let k = 0; k < W; k++) e += x[i + k] ** 2; E.push(Math.sqrt(e / W)); }
  const mx = Math.max(...E, 0), so = [...E].sort((a, b) => a - b), nf = so[Math.floor(so.length * 0.1)] || 0; if (mx < 0.006) return null; const th = Math.max(mx * 0.05, nf * 2.2, 0.002);
  let a = E.findIndex((e) => e > th), b = E.length - 1; while (b > a && E[b] < th) b--; if (a < 0) return null; a = Math.max(0, a - 8); b = Math.min(E.length, b + 10);
  const y = x.slice(a * W, b * W); let m = 0; for (const v of y) m = Math.max(m, Math.abs(v)); return m ? y.map((v) => (v / m) * 0.92) : null;
}
