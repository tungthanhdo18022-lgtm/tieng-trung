import { useMemo, useState } from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { WORDS, type Word } from '../lib/data';
import { charsFor } from '../lib/han';
import { surface, toneOf } from '../lib/text';
import { playWord, wordUrl } from '../lib/audio';
import { acc, useStore } from '../lib/store';
import { Py, SayWord, Speak, ToneCurve } from './kit';
import { Speaker } from './Speaker';
/** 20 cặp thanh hai âm tiết: khó nhất với người Việt không phải từng thanh mà là chỗ nối giữa hai thanh. */
const TIP: Record<string, string> = {
  '1-1': 'Giữ hai chữ cao và phẳng như nhau, chữ sau không được tụt xuống.', '1-2': 'Bắt đầu cao, hạ xuống lưng chừng rồi mới đi lên.', '1-3': 'Từ cao rơi hẳn xuống thấp. Thanh 3 cuối câu có thể lên nhẹ.', '1-4': 'Cả hai đều bắt đầu ở đỉnh giọng, chữ sau rơi nhanh.', '1-5': 'Chữ sau rất ngắn, nhẹ, rơi xuống lưng chừng.',
  '2-1': 'Lên tới đỉnh thì giữ luôn ở đó cho chữ sau.', '2-2': 'Lên, hạ nhanh, lại lên. Đừng để chữ thứ hai bị phẳng.', '2-3': 'Lên cao rồi xuống thẳng đáy, giữ thấp.', '2-4': 'Lên tới đỉnh rồi rơi xuống, như một ngọn đồi.', '2-5': 'Chữ sau nhẹ, nằm ở giữa giọng.',
  '3-1': 'Thanh 3 chỉ xuống thấp, không cần vòng lên, rồi bật thẳng lên cao.', '3-2': 'Xuống thấp, giữ một chút rồi kéo lên.', '3-3': 'Chữ trước đổi thành thanh 2. Đọc như cặp 2-3.', '3-4': 'Từ đáy nhảy lên đỉnh rồi rơi. Đừng nối hai chữ thành một đường.', '3-5': 'Sau thanh 3, chữ nhẹ hơi cao lên.',
  '4-1': 'Rơi xuống, rồi nhảy lại lên cao và giữ phẳng.', '4-2': 'Rơi xuống đáy rồi từ giữa đi lên.', '4-3': 'Rơi, rồi giữ thấp luôn.', '4-4': 'Hai lần rơi. Chữ trước rơi nửa chừng, chữ sau rơi hết.', '4-5': 'Rơi mạnh, chữ sau chạm nhẹ ở đáy.',
};
const tones = (w: Word) => w.p.split('.').map(toneOf);
export function TonePairs() {
  const sound = useStore((s) => s.sound); const by = useMemo(() => { const m: Record<string, Word[]> = {}; for (const w of WORDS) { const t = tones(w); if (t.length === 2 && [...w.zh].length === 2 && !/[一不]/.test(w.zh) && t[0] < 5) (m[t.join('-')] ||= []).push(w); } return m; }, []);
  const [k, setK] = useState('1-1'); const [i, setI] = useState(0); const list = by[k] || []; const w = list[i % Math.max(1, list.length)]; const [a, b] = k.split('-').map(Number); const p = w?.p.split('.') || []; const pct = (t: number) => { const v = acc(sound['t:' + t]); return v == null ? null : Math.round(v * 100); };
  const pick = (x: string) => { setK(x); setI(0); const f = by[x]?.[0]; if (f) playWord(f.zh, f.p.split('.'), f.lv); };
  return <div className="stack l"><p style={{ maxWidth: '66ch' }}>Đọc đúng từng thanh vẫn chưa đủ, vì trong câu hai thanh luôn nối vào nhau. Bảng này có đủ 20 cách ghép. Mỗi ngày luyện một hàng là vừa.</p>
    <div className="grid2" style={{ alignItems: 'start' }}><section className="card stack s"><h2>Chọn cặp thanh</h2><p className="mute">Hàng là chữ trước, cột là chữ sau.</p><table className="tp"><thead><tr><th aria-label="Chữ trước" style={{ width: 26 }} />{[1, 2, 3, 4, 5].map((y) => <th key={y} scope="col">{y === 5 ? 'nhẹ' : y}</th>)}</tr></thead><tbody>{[1, 2, 3, 4].map((x) => <tr key={x}><th scope="row">{x}</th>{[1, 2, 3, 4, 5].map((y) => <td key={y}><button className={k === `${x}-${y}` ? 'on' : ''} aria-pressed={k === `${x}-${y}`} aria-label={`Thanh ${x} rồi ${y === 5 ? 'thanh nhẹ' : 'thanh ' + y}`} onClick={() => pick(`${x}-${y}`)}><ToneCurve t={x === 3 && y === 3 ? 2 : x} w={21} sw={8} /><ToneCurve t={y} w={21} sw={8} /></button></td>)}</tr>)}</tbody></table></section>
      {w && <section className="card stack"><div className="row sp w"><h2>Thanh {a} + {b === 5 ? 'thanh nhẹ' : `thanh ${b}`}</h2><span className="mute small">{[a, b].filter((t, j, all) => all.indexOf(t) === j && pct(t) != null).map((t) => `thanh ${t === 5 ? 'nhẹ' : t}: ${pct(t)}%`).join(', ')}</span></div><p>{TIP[k]}</p>
        <div className="c stack s" style={{ justifyItems: 'center' }}><p className="zh" style={{ fontSize: 'clamp(56px,14vw,80px)', lineHeight: 1.1 }}>{w.zh}</p><Py p={p} /><p className="mute" style={{ fontSize: 20 }}>{w.vi}</p><div className="row"><SayWord w={w} fill /><Speak slow onPlay={() => playWord(w.zh, p, w.lv, 0.65)} /></div></div>
        <Speaker key={w.id} syls={surface([{ t: w.zh, p }]).flat().map((x) => x.toLowerCase())} chars={charsFor(w.zh, 2)} refUrl={wordUrl(w.zh, p)} />
        {list.length > 1 && <button className="btn line" onClick={() => setI(i + 1)}>Từ khác cùng cặp thanh ({list.length} từ)<ArrowRight size={20} weight="bold" /></button>}</section>}</div></div>;
}
