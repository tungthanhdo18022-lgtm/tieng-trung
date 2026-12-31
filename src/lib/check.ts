import { decode, mark, markWord, plain, toneOf, type Tok } from './text';
/** Chấm câu trả lời mở: đủ ý là đúng, không cần trùng nguyên văn. */
export const hanOnly = (s: string) => s.replace(/[^\u3400-\u9fff]/g, '');
const noTone = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z]/g, '');
export type Verdict = { ok: boolean; exact: boolean; miss: string[][]; hit: number };
export function checkFree(input: string, zh: string, need: string[][], py: (c: string) => string): Verdict {
  const han = hanOnly(input), target = hanOnly(plain(zh)); const roman = han.length < 2; const text = roman ? noTone(input) : han;
  const has = (alt: string) => (roman ? text.includes(noTone([...alt].map(py).join(''))) : text.includes(alt));
  const miss = need.filter((g) => !g.some(has)); const exact = roman ? text === noTone(decode(zh).flatMap((k) => k.p).join('')) : text === target;
  return { ok: exact || miss.length === 0, exact, miss: exact ? [] : miss, hit: need.length - miss.length };
}
/** Pinyin người học gõ: chấp nhận dấu (nǐ hǎo), số (ni3 hao3) hoặc không ghi thanh. */
export function checkPinyin(input: string, p: string[]): { ok: boolean; tones: 'none' | 'ok' | 'bad'; said: string } {
  const src = input.toLowerCase().replace(/v|u:/g, 'ü').normalize('NFC'); const plainOk = noTone(src.replace(/ü/g, 'u')) === p.map((s) => s.slice(0, -1).toLowerCase().replace(/v/g, 'u')).join('') || noTone(src.replace(/ü/g, 'u')) === p.map((s) => s.slice(0, -1).toLowerCase().replace(/v/g, 'u').replace(/([^e])r$/, '$1')).join('');
  const digits = /[1-5]/.test(src), marks = /[\u0300\u0301\u0304\u030c]/.test(src.normalize('NFD')); if (!digits && !marks) return { ok: plainOk, tones: 'none', said: src };
  const said = digits ? src.replace(/([a-zü]+?)([1-5])/g, (_, s: string, t: string) => mark(s.replace(/ü/g, 'v') + t)) : src; const N = (x: string) => x.normalize('NFC').toLowerCase().replace(/[\s'’\-0-5]/g, '');
  return { ok: plainOk, tones: N(said) === N(markWord(p)) ? 'ok' : 'bad', said: N(said) };
}
const SUBJ = /^(我|你|您|他|她|它|我们|你们|他们|她们|大家|阿明|李月|小兰)$/; const TIME = /^(今天|明天|昨天|现在|早上|上午|中午|下午|晚上|今年|明年|去年|星期[一二三四五六日天]|周[一二三四五六日])$/; const NUM = /^[一二两三四五六七八九十零百]+$/, UNIT = /^(点|分|半|月|日|号|年)$/;
/** các trật tự từ khác vẫn đúng: thời gian đứng trước hoặc sau chủ ngữ */
export function orders(toks: Tok[]): string[][] {
  const w = toks.filter((k) => k.p.length).map((k) => k.t); const out = [w]; const run = (i: number) => { let j = i; while (j < w.length && (TIME.test(w[j]) || (NUM.test(w[j]) && UNIT.test(w[j + 1] || '')) || (UNIT.test(w[j]) && j > i))) j++; return j; };
  if (SUBJ.test(w[0])) { const e = run(1); if (e > 1 && e < w.length) out.push([...w.slice(1, e), w[0], ...w.slice(e)]); }
  else { const e = run(0); if (e > 0 && e < w.length - 1 && SUBJ.test(w[e])) out.push([w[e], ...w.slice(0, e), ...w.slice(e + 1)]); }
  return out;
}
/** so câu ghép của người học với các trật tự đúng, trả về vị trí sai đầu tiên */
export function compareOrder(mine: string[], toks: Tok[]): { ok: boolean; at: number; want: string } {
  let best = { ok: false, at: -1, want: '' }; for (const o of orders(toks)) { if (o.join('') === mine.join('')) return { ok: true, at: -1, want: '' }; let i = 0; while (i < o.length && o[i] === mine[i]) i++; if (i > best.at) best = { ok: false, at: i, want: o[i] }; } return best;
}
export { toneOf };
