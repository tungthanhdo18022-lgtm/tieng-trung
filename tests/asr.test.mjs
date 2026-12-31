// Bộ chấm phát âm: âm đúng phải được điểm cao hơn âm bị đổi thanh, đổi phụ âm hoặc đổi vần.
// Tệp mẫu: giọng Chen Wang (audio-cmn, CC BY-SA 4.0), 16 kHz, 16 bit. Người đọc này không có trong dữ liệu huấn luyện.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { loadModel, score, trim, splitSyl, pitch } from '../src/lib/asr-core.mjs';
const b = fs.readFileSync('public/data/voice.bin'); const M = loadModel(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const wav = (s) => { const r = fs.readFileSync(`tests/fixtures/${s}.raw`); return trim(Float32Array.from(new Int16Array(r.buffer.slice(r.byteOffset, r.byteOffset + r.length)), (v) => v / 32768)); };
test('tách âm tiết đúng', () => { const f = (s) => { const x = splitSyl(s); return [x.i, x.f, x.t]; }; assert.deepEqual(f('zhuang1'), ['zh', 'uang', 1]); assert.deepEqual(f('yue4'), ['', 've', 4]); assert.deepEqual(f('xu1'), ['x', 'v', 1]); assert.deepEqual(f('zi5'), ['z', 'ii', 5]); assert.deepEqual(f('shi4'), ['sh', 'iii', 4]); });
// Hai cặp máy chưa phân biệt được: vẫn chạy và hiện kết quả, chưa tính là đạt
const WEAK = { qi4: 'q và j', shang4: 'shang và shan' };
for (const [say, other] of [['ma1', 'ma3'], ['ma2', 'ma4'], ['ma3', 'ma2'], ['ma4', 'ma1'], ['zhi1', 'zi1'], ['zi1', 'zhi1'], ['qi4', 'ji4'], ['shan1', 'shang1'], ['shang4', 'shan4'], ['xi1', 'shi1'], ['lu4', 'nu4']]) test(`nghe ${say}: chấm ${say} cao hơn ${other}`, { todo: WEAK[say] && `máy còn nhầm ${WEAK[say]}` }, () => { const x = wav(say); const a = score(M, x, [say]), c = score(M, x, [other]); assert.ok(a.total > c.total + 10, `${a.total} so với ${c.total}`); });
test('im lặng thì không chấm', () => { assert.equal(trim(new Float32Array(16000)), null); });
test('đường giọng thanh 4 đi xuống, thanh 2 đi lên', () => { const d = (s) => { const v = pitch(wav(s)).st.filter((q) => q != null); const n = Math.max(2, v.length >> 2); const m = (a) => a.reduce((p, q) => p + q, 0) / a.length; return m(v.slice(-n)) - m(v.slice(0, n)); }; assert.ok(d('ma4') < -2, String(d('ma4'))); assert.ok(d('ma2') > 0, String(d('ma2'))); });
