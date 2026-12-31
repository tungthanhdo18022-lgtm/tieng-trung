// Chép các tệp câu đã tạo vào public/audio/s, chỉ giữ tệp mà nội dung thật sự dùng.
import fs from 'node:fs';
const from = process.argv[2]; if (!from) { console.error('Cách dùng: node scripts/collect-audio.mjs <thư mục chứa mp3>'); process.exit(1); }
const clips = JSON.parse(fs.readFileSync('data/clips.json', 'utf8')); const out = 'public/audio/s'; fs.mkdirSync(out, { recursive: true });
const keep = new Set(clips.map((c) => c.key + '.mp3')); let add = 0; const miss = [];
for (const f of keep) { if (fs.existsSync(`${out}/${f}`)) continue; if (fs.existsSync(`${from}/${f}`)) { fs.copyFileSync(`${from}/${f}`, `${out}/${f}`); add++; } else miss.push(f); }
let del = 0; for (const f of fs.readdirSync(out)) if (!keep.has(f)) { fs.unlinkSync(`${out}/${f}`); del++; }
console.log(`Cần ${keep.size}, thêm ${add}, bỏ ${del}, còn thiếu ${miss.length}`, miss.slice(0, 5));
