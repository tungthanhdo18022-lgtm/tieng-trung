// Chép dữ liệu nét chữ (hanzi-writer-data) của các chữ dùng trong web sang public/strokes. Chạy tự động trước dev/build.
import fs from 'node:fs'; import path from 'node:path';
const R = path.resolve(import.meta.dirname, '..'), src = path.join(R, 'node_modules/hanzi-writer-data'), out = path.join(R, 'public/strokes');
fs.mkdirSync(out, { recursive: true }); let n = 0, miss = [];
for (const l of fs.readFileSync(path.join(R, 'data/chars.tsv'), 'utf8').split('\n')) { const c = l.split('\t')[0]; if (!c) continue; const f = path.join(src, c + '.json'), o = path.join(out, c.codePointAt(0).toString(16) + '.json'); if (!fs.existsSync(f)) { miss.push(c); continue; } if (!fs.existsSync(o)) fs.copyFileSync(f, o); n++; }
console.log(`Nét chữ: ${n} chữ${miss.length ? ', thiếu ' + miss.join('') : ''}`);
