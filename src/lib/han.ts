import { isHan } from './text';
/** chia chữ Hán theo số âm tiết, gộp 儿 cuốn lưỡi vào chữ trước */
export const charsFor = (t: string, n: number) => { const c = [...t].filter(isHan); if (c.length === n) return c; const o: string[] = []; for (const x of c) { if (x === '儿' && o.length && c.length > n) o[o.length - 1] += x; else o.push(x); } return o.slice(0, n); };
