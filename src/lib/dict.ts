import { base, decode, mark, toneOf } from './text';
/** Chấm nghe chép: tách riêng phần âm, dấu thanh và mặt chữ để biết sai ở đâu. */
export type DictKind = 'ok' | 'syl' | 'tone' | 'notone' | 'neutral' | 'extra' | 'format' | 'homo' | 'miss' | 'char';
export type DictRes = { kind: DictKind; at: number; unit: number; why: string; lost?: string; mine?: string; want?: string };
const COMB: Record<string, number> = { '\u0304': 1, '\u0301': 2, '\u030c': 3, '\u0300': 4 };
const trimHan = (s: string) => s.normalize('NFKC').replace(/[\s\p{P}]/gu, '');
function letters(s: string) {
  const out: { c: string; t: number[] }[] = [];
  for (const c of s.toLowerCase().normalize('NFKC').replace(/u:|v/g, 'ü').normalize('NFD')) {
    if (/[\s\p{P}]/u.test(c)) continue; const last = out.at(-1);
    if (c === '\u0308') { if (last) last.c = 'ü'; continue; }
    const n = COMB[c] || (/[0-5]/.test(c) ? +c || 5 : 0); if (n) { last?.t.push(n); continue; }
    out.push({ c, t: [] });
  }
  return out;
}
const nth = (i: number) => `Âm tiết thứ ${i + 1}`;
/** pinyin: nhận dấu (mǎi), số (mai3), viết hoa, viết liền. zh dùng để nhận cả thanh gốc của 一 và 不 */
export function gradePinyin(input: string, p: string[], zh = ''): Omit<DictRes, 'unit'> {
  const raw = letters(input), ch = [...trimHan(zh)]; let pos = 0, none = -1, bad = -1, soft = -1;
  for (let i = 0; i < p.length; i++) {
    const want = base(p[i]).replace(/v/g, 'ü'), t = toneOf(p[i]); let n = want.length; const said = (k: number) => raw.slice(pos, pos + k).map((x) => x.c).join('');
    if (said(n) !== want) { // nǎr gõ thành na, hoặc ü gõ thành u sau j q x y
      if (want.replace(/ü/g, 'u') !== said(n).replace(/ü/g, 'u') || /^[nl]ü/.test(want)) return { kind: 'syl', at: i, why: `${nth(i)} chưa khớp phần âm. Nghe lại âm đó trước, thêm thanh sau.` };
    }
    const ts = raw.slice(pos, pos + n).flatMap((x) => x.t); if (ts.length > 1) return { kind: 'format', at: i, why: `${nth(i)} có hai ký hiệu thanh. Dùng dấu hoặc dùng số, chỉ một cách.` };
    const g = ts[0]; if (!g) { if (t !== 5 && none < 0) none = i; }
    else if (g !== t) { const base1 = (ch[i] === '一' && g === 1) || (ch[i] === '不' && g === 4) || (t === 3 && g === 2 && i + 1 < p.length && toneOf(p[i + 1]) === 3); if (!base1) { if (t === 5) { if (soft < 0) soft = i; } else if (bad < 0) bad = i; } }
    pos += n;
  }
  if (pos < raw.length) return { kind: 'extra', at: p.length - 1, why: 'Có phần thừa ở cuối. Đếm lại số âm tiết bạn nghe được.' };
  if (bad >= 0) return { kind: 'tone', at: bad, why: `Phần âm đúng hết. ${nth(bad)} sai thanh: nghe lại xem giọng đi lên, đi xuống hay giữ ngang.` };
  if (none >= 0) return { kind: 'notone', at: none, why: `Phần âm đúng. ${nth(none)} chưa ghi thanh nên chưa biết bạn nghe đúng thanh không. Thêm số 1–4 sau âm tiết, ví dụ ma3.` };
  if (soft >= 0) return { kind: 'neutral', at: soft, why: `${nth(soft)} đọc nhẹ. Để trống thanh hoặc ghi số 5.` };
  return { kind: 'ok', at: -1, why: 'Đúng cả âm và thanh.' };
}
const SAME = [/[他她它]/g, /[的得地]/g];
/** chấm cả câu hoặc một cụm. units: câu đã mã hoá, chia cụm; py: cách đọc của một chữ bất kỳ */
export function gradeDict(units: string[], input: string, one: number | null, py: (c: string) => string): DictRes {
  const pick = one == null ? units : [units[one]]; const toks = pick.flatMap((u) => decode(u)).filter((k) => k.p.length), p = toks.flatMap((k) => k.p), zh = toks.map((k) => k.t).join('');
  const unitAt = (i: number) => { if (one != null) return one; let k = 0; for (; k < units.length - 1; k++) { const n = decode(units[k]).reduce((a, x) => a + x.p.length, 0); if (i < n) break; i -= n; } return k; };
  const done = (r: Omit<DictRes, 'unit'>): DictRes => ({ ...r, unit: r.at < 0 ? -1 : unitAt(r.at) });
  if (!/[\u3400-\u9fff]/.test(input)) return done(gradePinyin(input, p, zh));
  const mine = trimHan(input); if (/[0-9]/.test(mine)) return done({ kind: 'format', at: 0, why: 'Hãy viết số bằng chữ Hán, ví dụ 三 thay cho 3.' });
  const fold = (s: string) => SAME.slice(0, 1).reduce((a, r) => a.replace(r, '他'), s); const A = [...fold(mine)], B = [...fold(zh)];
  if (A.join('') === B.join('')) return done({ kind: 'ok', at: -1, why: mine !== zh ? 'Đúng. Chỉ nghe tā thì viết 他 hay 她 đều được.' : 'Đúng từng chữ.' });
  let i = 0; while (i < A.length && A[i] === B[i]) i++; let e = 0; while (e < Math.min(A.length, B.length) - i && A[A.length - 1 - e] === B[B.length - 1 - e]) e++;
  const a = A.slice(i, A.length - e).join(''), b = B.slice(i, B.length - e).join(''), at = Math.min(i, B.length - 1);
  if (!a && b) return done({ kind: 'miss', at, lost: b, why: `Thiếu ${[...b].length} chữ. Nghe lại đúng đoạn này trong cả câu.` });
  if (!b) return done({ kind: 'extra', at, why: `Thừa "${a}". So lại với câu nghe.` });
  const plainPy = (s: string) => s.normalize('NFD').replace(/[\u0300\u0301\u0304\u030c]/g, '').normalize('NFC').toLowerCase();
  if (a.length === b.length) { const pa = [...a].map((c) => py(c)), pb = p.slice(i, i + b.length).map((x) => mark(x)); if (pa.every((x, k) => x && plainPy(x) === plainPy(pb[k]))) return done({ kind: 'homo', at, mine: a, want: b, why: pa.every((x, k) => x === pb[k]) ? 'Nghe đúng âm nhưng chọn nhầm chữ đồng âm.' : 'Âm gần giống nhưng khác thanh, nên thành chữ khác nghĩa.' }); }
  return done({ kind: 'char', at, mine: a, want: b, why: 'Có chữ khác với câu nghe. Nếu nghe ra âm mà khó chọn chữ, thử gõ pinyin trước.' });
}
