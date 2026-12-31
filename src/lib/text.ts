// @ts-ignore tệp .mjs dùng chung với bước biên dịch nội dung
import { hash as h, decode as d, plain as p, surface as s, audioKey as a } from '../../scripts/shared.mjs';
export type Tok = { t: string; p: string[] };
export const hash: (s: string) => string = h;
export const decode: (s: string) => Tok[] = d;
export const plain: (s: string) => string = p;
export const surface: (t: Tok[]) => string[][] = s;
export const audioKey: (zh: string, role?: string) => { key: string; role: string } = a;

const V: Record<string, string> = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', v: 'ǖǘǚǜ' };
/** "hao3" -> "hǎo" */
export function mark(syl: string): string {
  const t = +syl.slice(-1); let b = syl.slice(0, -1); const cap = b[0] !== b[0].toLowerCase(); b = b.toLowerCase();
  let r = b;
  if (t >= 1 && t <= 4) {
    let i = b.search(/[ae]/); if (i < 0) i = b.indexOf('ou'); if (i < 0) for (let k = b.length - 1; k >= 0; k--) if ('iouv'.includes(b[k])) { i = k; break; }
    r = b.slice(0, i) + V[b[i]][t - 1] + b.slice(i + 1);
  }
  r = r.replace('v', 'ü');
  return cap ? r[0].toUpperCase() + r.slice(1) : r;
}
export const toneOf = (syl: string) => +syl.slice(-1);
export const base = (syl: string) => syl.slice(0, -1).toLowerCase();
/** ghép âm tiết thành từ, thêm dấu ' khi cần */
export const markWord = (p: string[]) => p.map((s, i) => (i && /^[aoe]/i.test(s) ? "'" : '') + mark(s)).join('');
export const pyLine = (enc: string) => decode(enc).map((k) => (k.p.length ? markWord(k.p) : k.t)).join(' ').replace(/ ([，。！？、：；…”])/g, '$1');
/** bỏ dấu tiếng Việt + pinyin để tìm kiếm */
export const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
export const isHan = (c: string) => /[\u3400-\u9fff]/.test(c);
export function shuffle<T>(a: T[], rnd: () => number = Math.random): T[] { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
export const sample = <T,>(a: T[], n: number, rnd?: () => number) => shuffle(a, rnd).slice(0, n);
/** bộ sinh số ngẫu nhiên có hạt giống: cùng ngày -> cùng đề */
export function seeded(seed: string) { let x = parseInt(hash(seed).slice(-6), 36) || 1; return () => { x = (x * 1664525 + 1013904223) % 4294967296; return x / 4294967296; }; }
