import { useEffect, useState } from 'react';
import { CheckCircle, Circle, Play, Stop } from '@phosphor-icons/react';
import { LAB, LV_NAME, TOPICS, lessonOf, packOf, wordsOf, type Lesson } from '../lib/data';
import { STARTER } from '../content/starter';
import { UNITS, isDone, lessonIds, lessonLabel, lessonProgress } from '../lib/plan';
import { useStore } from '../lib/store';
import { playSeq, stop } from '../lib/audio';
import { Bar, Rich, SaySent, Seg, Sent, Stroke, WordRow } from '../ui/kit';
import { StarterBlocks } from '../ui/StarterBlocks';
import { GrammarPoint } from '../ui/Grammar';
import { CAST } from '../ui/Scene';

export const VocabGuide = ({ L, from = 0, to = 9 }: { L: Lesson; from?: number; to?: number }) => <>{L.guide.slice(from, to).map((g) => <section key={g.t} className="card stack"><h3>{g.t}</h3><Rich t={g.d} /><div className="stack s">{g.ex.map(([z, vi]) => <div key={z} className="sunk row"><div className="grow"><Sent s={z} py /><p className="mute">{vi}</p></div><SaySent s={z} /></div>)}</div></section>)}</>;
export function DialogueView({ L, on = -1, hide }: { L: Lesson; on?: number; hide?: { zh?: boolean; vi?: boolean; role?: string } }) {
  return <div className="stack s">{L.dialogue.map(([r, z, vi], i) => { const c = CAST[r] || [r, '']; return <div className="say" key={i}><div className={`ava ${c[1]}`} title={c[0]}>{c[0][0]}</div><div className={`bub${on === i ? ' on' : ''}`}><div className="row top"><div className="grow"><p className="small mute">{c[0]}</p>{hide?.zh || hide?.role === r ? <p className="mute">{hide?.role === r ? `Lượt của bạn: ${vi}` : '· · ·'}</p> : <><Sent s={z} />{!hide?.vi && <p className="mute" style={{ marginTop: 4 }}>{vi}</p>}</>}</div><SaySent s={z} role={r} /></div></div></div>; })}</div>;
}
/** Nghe hội thoại theo ý mình: chậm, nghỉ để nhắc lại, ẩn chữ trước khi nghe */
function DialogueTab({ L }: { L: Lesson }) {
  const [on, setOn] = useState(-1), [run, setRun] = useState(false), [how, setHow] = useState<'all' | 'slow' | 'echo'>('all'), [zh, setZh] = useState(false), [vi, setVi] = useState(true); useEffect(() => stop, []);
  const play = async () => { if (run) { stop(); setRun(false); setOn(-1); return; } setRun(true); await playSeq(L.dialogue.map(([r, z]) => [z, r]), setOn, 350, how === 'slow' ? 0.72 : undefined, how === 'echo'); setRun(false); setOn(-1); };
  return <section className="stack"><h2>{L.scene}</h2><div className="card stack s"><Seg v={how} set={(x) => { stop(); setRun(false); setHow(x); }} items={[['all', 'Nghe liền'], ['slow', 'Nghe chậm'], ['echo', 'Nghỉ để nhắc lại']]} /><div className="row w"><button className="btn p" onClick={play}>{run ? <><Stop size={18} weight="fill" />Dừng</> : <><Play size={18} weight="fill" />Nghe cả đoạn</>}</button><label className="row" style={{ minHeight: 44 }}><input type="checkbox" className="ck" checked={zh} onChange={(e) => setZh(e.target.checked)} />Ẩn chữ Hán</label><label className="row" style={{ minHeight: 44 }}><input type="checkbox" className="ck" checked={!vi} onChange={(e) => setVi(!e.target.checked)} />Ẩn nghĩa</label></div>{how === 'echo' && <p className="mute">Sau mỗi câu có một khoảng lặng đủ dài để bạn nói lại.</p>}</div><DialogueView L={L} on={on} hide={{ zh, vi: !vi }} /></section>;
}
export function LessonPage({ id }: { id: string }) {
  const s = useStore((x) => x); const [tab, setTab] = useState<'plan' | 'w' | 'd' | 'g' | 'c'>('plan'); 
  const L = lessonOf(id), P = packOf(id), S = STARTER.find((x) => x.id === id); if (!L && !P && !S) return <p>Không có bài này. <a className="pri b" href="#/lo-trinh">Về lộ trình</a></p>;
  const units = UNITS.filter((u) => u.lesson === id && u.kind !== 'mock' && u.kind !== 'k'); const next = units.find((u) => !isDone(s, u)); const ids = lessonIds(), at = ids.indexOf(id); const pr = lessonProgress(s, id); const words = wordsOf(id);
  return <div className="stack l">
    <header className="stack s"><p className="mute"><a href="#/lo-trinh" className="pri b">Lộ trình</a> · {lessonLabel(id)}</p><h1>{L?.title || P?.title || S?.title}</h1>{L && <p className="zh" style={{ fontSize: 26 }}>{L.zh}</p>}<p className="mute">{L?.sub || S?.sub || `25 từ ${LV_NAME(3)}, mỗi từ có câu ví dụ, cách viết và bài tập.`}</p><div style={{ maxWidth: 420 }}><Bar v={pr} /></div>
      {next && <div style={{ marginTop: 8 }}><a className="btn p" href={`#/hoc/${next.id}`}>{pr ? 'Học tiếp' : 'Bắt đầu'}: {next.title.toLowerCase()}</a></div>}</header>
    {!S && <Seg v={tab} set={setTab} items={L ? [['plan', 'Cách học'], ['w', 'Từ vựng'], ['d', 'Hội thoại'], ['g', 'Ngữ pháp'], ['c', 'Chữ viết']] : [['plan', 'Cách học'], ['w', 'Từ vựng']]} />}
    {(tab === 'plan' || S) && <div className="grid2" style={{ alignItems: 'start' }}>
      <section className="list">{units.map((u) => <a key={u.id} className="li h" style={{ gridTemplateColumns: '32px minmax(0,1fr) auto' }} href={`#/hoc/${u.id}`}>{isDone(s, u) ? <CheckCircle size={30} weight="fill" className="jade" /> : <Circle size={30} className="mute" />}<span><b>{u.title}</b><br /><span className="mute small">{u.how[0]}</span></span><span className="mute">{u.mins}'{s.units[u.id]?.score != null ? <><br /><b className="jade">{Math.round(s.units[u.id].score! * 100)}%</b></> : ''}</span></a>)}</section>
      {(L || S) && <section className="card stack s"><h3>Học xong bài này bạn làm được</h3><ul className="how">{(L?.goals || S!.goals).map((g) => <li key={g}>{g}</li>)}</ul>{L?.note && <><hr className="hr" /><p className="b">Mẹo văn hóa</p><Rich t={L.note} /></>}</section>}</div>}
    {tab === 'plan' && [...LAB, ...TOPICS].some((x) => x.l === id) && <section className="stack s"><h2>Nghe và nói với bài này</h2><div className="list">{[...LAB, ...TOPICS].filter((x) => x.l === id).map((x) => <a key={x.id} className="li h" style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }} href={`#/nghe-noi/${x.id}`}><b>{x.t}</b><span className="mute small">{x.id.startsWith('PX') ? 'Nghe và xác nhận' : 'Nghe chép, nói đuổi'}</span></a>)}</div></section>}
    {S && <StarterBlocks S={S} />}
    {tab === 'w' && <>{L && <VocabGuide L={L} />}<section className="stack s"><h2>Tất cả từ trong bài</h2><div className="list">{words.map((w) => <WordRow key={w.id} w={w} />)}</div></section></>}
    {tab === 'd' && L && <DialogueTab L={L} />}
    {tab === 'g' && L && <section className="stack l">{L.grammar.map((g, i) => <GrammarPoint key={i} g={g} n={i} />)}</section>}
    {tab === 'c' && L && <section className="grid2">{L.chars.map(([c, h]) => <div key={c} className="card row top"><Stroke c={c} size={124} onClick /><div className="grow"><p>{h}</p><p className="mute small" style={{ marginTop: 6 }}>Bấm vào chữ để xem nét chạy.</p></div></div>)}</section>}
    <nav className="row sp" aria-label="Chuyển bài">{at > 0 ? <a className="btn line s" href={`#/bai/${ids[at - 1]}`}>Bài trước</a> : <span />}{at < ids.length - 1 && <a className="btn line s" href={`#/bai/${ids[at + 1]}`}>Bài sau</a>}</nav>
  </div>;
}
