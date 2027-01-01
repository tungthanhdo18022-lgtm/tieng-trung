/** Nhận xét cách nói theo cụm: hụt âm, ngắt giữa cụm, chậm dần. Mỗi lần chỉ trả về một điều đáng sửa nhất. */
export type Span = { from: number; to: number; score: number };
export type Flow = { k: 'leak' | 'drop' | 'break' | 'lag' | 'ok'; unit: number; txt: string };
const W = 160; // 10 ms ở 16 kHz
/** các khoảng lặng dài trong lời nói, tính bằng giây */
export function gaps(x: Float32Array, min = 0.4): [number, number][] {
  const E: number[] = []; for (let i = 0; i + W <= x.length; i += W) { let e = 0; for (let k = 0; k < W; k++) e += x[i + k] ** 2; E.push(Math.sqrt(e / W)); }
  const mx = Math.max(...E, 0), th = mx * 0.06; const out: [number, number][] = []; let s = -1, seen = false;
  E.forEach((e, i) => { if (e > th) { if (seen && s >= 0 && (i - s) * 0.01 >= min) out.push([s * 0.01, i * 0.01]); s = -1; seen = true; } else if (s < 0) s = i; }); return out;
}
/** tiếng mẫu lọt vào micro: bản thu chứa gần như nguyên sóng của mẫu */
export function leaked(me: Float32Array, ref: Float32Array): boolean {
  const D = 4, ds = (x: Float32Array) => { const y = new Float32Array(Math.floor(x.length / D)); for (let i = 0; i < y.length; i++) { let v = 0; for (let k = 0; k < D; k++) v += x[i * D + k]; y[i] = v; } return y; };
  const a = ds(me), r = ds(ref); let best = 0, at = 0; for (let i = 0; i < r.length; i += 200) best = Math.max(best, Math.abs(r[i])); if (!best) return false;
  // lấy đoạn 0,35 giây to nhất của mẫu rồi dò trong bản thu
  const n = Math.min(1400, r.length); let pe = -1; for (let i = 0; i + n <= r.length; i += 200) { let e = 0; for (let k = 0; k < n; k += 4) e += r[i + k] ** 2; if (e > pe) { pe = e; at = i; } }
  const q = r.subarray(at, at + n); let qq = 0; for (const v of q) qq += v * v; let top = 0;
  for (let i = 0; i + n <= a.length; i++) { let c = 0, e = 0; for (let k = 0; k < n; k += 2) { c += a[i + k] * q[k]; e += a[i + k] ** 2; } top = Math.max(top, Math.abs(c * 2) / Math.sqrt(e * 2 * qq + 1e-9)); }
  return top > 0.6;
}
/** sizes: số âm tiết mỗi cụm; names: chữ của từng âm tiết; split: xác định lại chỗ nghỉ nằm sau âm thứ mấy */
export function flow(me: Span[], ref: Span[] | null, quiet: [number, number][], sizes: number[], names: string[], split?: (at: number, near: number) => number): Flow {
  const start: number[] = []; sizes.reduce((a, n) => (start.push(a), a + n), 0); const unit = (i: number) => { let u = 0; while (u + 1 < sizes.length && i >= start[u + 1]) u++; return u; };
  const low = me.reduce((m, s, i) => (s.score < me[m].score ? i : m), 0);
  if (me[low] && me[low].score < 35) return { k: 'drop', unit: unit(low), txt: `Âm "${names[low]}" bị hụt, máy gần như không nghe ra. Nói riêng cụm này hai lần rồi nối lại cả câu.` };
  for (const [a, b] of quiet) { const mid = (a + b) / 2; let i = -1; me.forEach((s, k) => { if ((s.from + s.to) / 2 < mid) i = k; }); if (i < 0) continue; if (split) i = split(mid, i); if (i >= 0 && i + 1 < me.length && unit(i) === unit(i + 1)) return { k: 'break', unit: unit(i), txt: `Bạn ngắt giữa "${names[i]}" và "${names[i + 1]}". Hai âm này thuộc một cụm, hãy nói liền.` }; }
  if (ref && ref.length === me.length && sizes.length > 1 && me.length > 2) {
    const rel = (s: Span[], i: number) => s[i].from - s[0].from; const late = sizes.map((_, u) => (u ? rel(me, start[u]) - rel(ref, start[u]) : 0)); const last = late.at(-1)!;
    if (last > 0.55 && late.every((v, i) => !i || v >= late[i - 1] - 0.08)) { let u = 1, j = 0; late.forEach((v, i) => { if (i && v - late[i - 1] > j) { j = v - late[i - 1]; u = i; } }); return { k: 'lag', unit: u, txt: 'Bạn chậm dần so với mẫu, chậm nhiều nhất trước cụm này. Chậm đều cả câu thì không sao, nhưng đừng dừng để nghĩ giữa câu.' }; }
  }
  return { k: 'ok', unit: -1, txt: 'Đủ âm, liền cụm, giữ được nhịp.' };
}
/** Căn giờ của từng âm hay lệch một âm quanh chỗ nghỉ. Cắt bản thu tại chỗ nghỉ, chấm hai nửa, chọn cách chia khớp nhất. */
export const splitBy = (score: (x: Float32Array, syls: string[]) => number, x: Float32Array, syls: string[]) => (at: number, near: number) => {
  const c = Math.round(at * 16000), a = x.slice(0, c), b = x.slice(c); let best = near, top = -1;
  for (const k of [near, near - 1, near + 1]) { if (k < 0 || k + 1 >= syls.length) continue; const v = (score(a, syls.slice(0, k + 1)) * (k + 1) + score(b, syls.slice(k + 1)) * (syls.length - k - 1)) / syls.length; if (v > top + 2) { top = v; best = k; } }
  return best;
};
