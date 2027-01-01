// @ts-ignore tệp .mjs dùng chung với bước biên dịch nội dung
import { numeric as n } from '../../scripts/pinyin.mjs';
import { mark } from './text';
/** tách chuỗi pinyin thành âm tiết dạng số; nhận cả dấu (wǒ) lẫn số (wo3) */
export function numeric(py: string, count: number): string[] | null {
  const s = py.trim().toLowerCase().replace(/u:|ü/g, 'v').replace(/([a-zv]+)([1-5])/g, (_, a: string, t: string) => `${mark(a + t)} `).replace(/v/g, 'ü'); if (!/^[a-z]/i.test(s.normalize('NFD'))) return null;
  const one = (x: string): string | null => { try { const r = n(x, 1); return r?.length === 1 ? r[0] : null; } catch { return null; } };
  const each = s.split(/[^\p{L}\p{M}]+/u).filter(Boolean).map(one); if (each.length > 1 && each.every(Boolean)) return each.length === count ? (each as string[]) : null; // đã cách từng âm tiết thì không tự tách thêm
  try { const r = n(s, count); return r?.length === count ? r : null; } catch { return null; }
}
