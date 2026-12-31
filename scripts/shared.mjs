// Hàm dùng chung cho bước biên dịch nội dung và cho ứng dụng.
export function hash(str) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (const ch of str) { const c = ch.codePointAt(0); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

/** Câu mã hoá: "我|wo3 喝|he1 水|shui3 。" -> [{t:'我', p:['wo3']}, ...] */
export function decode(s) {
  return s ? s.split(' ').map((x) => { const [t, p] = x.split('|'); return { t, p: p ? p.split('.') : [] }; }) : [];
}
export const plain = (s) => s.split(' ').map((x) => x.split('|')[0]).join('');

/** Biến điệu hai thanh 3 liền nhau khi nói (3-3 -> 2-3), tính theo từng cụm giữa hai dấu câu. */
export function surface(tokens) {
  const out = []; let group = [];
  const flush = () => {
    // trong từ trước, sau đó giữa các từ từ trái sang phải
    const flat = [];
    for (const w of group) {
      const p = [...w];
      for (let i = 0; i < p.length - 1; i++) if (p[i].endsWith('3') && p[i + 1].endsWith('3')) p[i] = p[i].slice(0, -1) + '2';
      flat.push(p);
    }
    for (let i = 0; i < flat.length - 1; i++) {
      const a = flat[i], b = flat[i + 1];
      if (a.at(-1).endsWith('3') && b[0].endsWith('3')) a[a.length - 1] = a.at(-1).slice(0, -1) + '2';
    }
    out.push(...flat); group = [];
  };
  for (const k of tokens) { if (k.p.length) group.push(k.p.map((x) => x.toLowerCase())); else flush(); }
  flush();
  return out;
}

/** Khoá tệp âm thanh. role: chữ cái nhân vật; bỏ trống = người dẫn (tự chọn nam/nữ). */
export function audioKey(zh, role) {
  const text = zh.replace(/[\s，。！？、：；“”"…·（）()—~]/g, '');
  const r = role || (parseInt(hash(text).slice(-2), 36) % 5 < 3 ? 'A' : 'B');
  return { key: hash(r + text), role: r };
}
