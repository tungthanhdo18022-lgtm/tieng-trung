import { useState } from 'react';
import type { Block, Starter } from '../content/starter';
import { FINALS, INITIALS, MINIMAL, TONES, finLabel, type Sound } from '../content/sounds';
import { mark } from '../lib/text';
import { playSyl, sylUrl } from '../lib/audio';
import { Py, Rich, SaySyl, Sheet, Speak, Stroke, ToneCurve } from './kit';
import { Speaker } from './Speaker';
import { playPy } from './play';
import { Mouth, placeOf } from './Mouth';

export function SoundCard({ s, kind }: { s: Sound; kind: 'i' | 'f' }) {
  const [open, set] = useState(false); const [say, setSay] = useState<string | null>(null);
  return <div className="sunk stack s"><div className="row"><span style={{ fontSize: 34, fontWeight: 800, minWidth: 58 }} lang="zh-Latn">{kind === 'f' ? finLabel(s.id).split(' ')[0] : s.id}</span><p className="grow">{s.like}</p></div>
    <div className="row w" style={{ gap: 8 }}>{s.ex.map((x) => <button key={x} className="btn s" style={{ background: 'var(--card)' }} onClick={() => playSyl(x)}><span className={`t${x.slice(-1)}`}>{mark(x)}</span></button>)}</div>
    <p><b>Đặt môi lưỡi:</b> {s.how}</p><p><b className="red">Dễ sai:</b> {s.err}</p>
    <div className="row"><button className="btn s p" onClick={() => { setSay(s.ex[0]); set(true); }}>Thử nói</button><span className="mute">Từ mẫu: <span className="zh" style={{ fontSize: 22 }}>{s.w[0]}</span> <Py p={s.w[1].split('.')} cls="b" /> {s.w[2]}</span></div>
    {open && <Sheet onClose={() => set(false)}><SoundLab s={s} kind={kind} start={say || s.ex[0]} /></Sheet>}</div>;
}
export function SoundLab({ s, kind, start }: { s: Sound; kind: 'i' | 'f'; start: string }) {
  const [syl, set] = useState(start); return <div className="stack"><h2>Luyện {kind === 'i' ? 'âm' : 'vần'} {kind === 'f' ? finLabel(s.id) : s.id}</h2><div className="row w" style={{ alignItems: 'center' }}>{placeOf(kind, s.id) && <Mouth kind={kind} id={s.id} />}<div className="stack s" style={{ flex: '1 1 220px' }}><p>{s.how}</p><p><b className="red">Dễ sai:</b> {s.err}</p></div></div><div className="row w" style={{ gap: 8 }}>{s.ex.map((x) => <button key={x} className={`btn s${x === syl ? ' p' : ''}`} onClick={() => { set(x); playSyl(x); }}>{mark(x)}</button>)}<SaySyl s={syl} fill /><Speak slow onPlay={() => playSyl(syl, 0.65)} /></div><Speaker syls={[syl]} refUrl={sylUrl(syl)} /></div>;
}
function Tones() {
  const [t, set] = useState<number | null>(null); return <section className="card stack"><h3>Năm đường giọng</h3><p className="mute">Đường càng cao thì giọng càng cao. Bấm để nghe.</p>{TONES.map((x) => <div key={x.id} className="sunk"><div className="row"><button aria-label={`Nghe ${x.name}`} onClick={() => playSyl(x.ex)}><ToneCurve t={x.id} w={76} /></button><div className="grow"><p><b className={`t${x.id}`} style={{ fontSize: 23 }}>{mark(x.ex)}</b> <b>{x.name}</b></p><p>{x.like}</p></div><SaySyl s={x.ex} /></div><p style={{ marginTop: 6 }}>{x.how}</p><p style={{ marginTop: 4 }}><b className="red">Dễ sai:</b> {x.err}</p>{x.id < 5 && <button className="btn s p" style={{ marginTop: 10 }} onClick={() => set(x.id)}>Thử nói {mark(x.ex)}</button>}</div>)}{t && <Sheet onClose={() => set(null)}><div className="stack"><h2>{TONES[t - 1].name}: {mark('ma' + t)}</h2><p>{TONES[t - 1].how}</p><div className="row"><SaySyl s={'ma' + t} fill /><Speak slow onPlay={() => playSyl('ma' + t, 0.65)} /></div><Speaker syls={['ma' + t]} refUrl={sylUrl('ma' + t)} /></div></Sheet>}</section>;
}
export function PairList({ ids }: { ids: string[] }) { return <>{MINIMAL.filter((m) => ids.includes(m.id)).map((m) => <section key={m.id} className="card stack s"><h3>So sánh: {m.title}</h3><p className="mute">{m.why}</p><div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fill, minmax(168px, 1fr))' }}>{m.pairs.map(([a, b]) => <div key={a + b} className="sunk row" style={{ padding: 6, gap: 4, justifyContent: 'center' }}>{[a, b].map((x) => <button key={x} className="btn s" style={{ background: 'var(--card)', padding: '0 12px' }} onClick={() => playSyl(x)}><span className={`t${x.slice(-1)}`}>{mark(x)}</span></button>)}</div>)}</div></section>)}</>; }
function One({ b }: { b: Block }) {
  if (b.k === 'text') return <section className="card stack s"><h3>{b.h}</h3><Rich t={b.p} /></section>;
  if (b.k === 'tones') return <Tones />;
  if (b.k === 'sounds') return <section className="card stack"><h3>{b.h}</h3><div className="grid2" style={{ gap: 12 }}>{b.ids.map((i) => { const s = (b.kind === 'i' ? INITIALS : FINALS).find((x) => x.id === i)!; return <SoundCard key={i} s={s} kind={b.kind} />; })}</div></section>;
  if (b.k === 'pairs') return <PairList ids={b.ids} />;
  if (b.k === 'table') return <section className="card stack s" style={{ overflowX: 'auto' }}><h3>{b.h}</h3><table className="tbl"><thead><tr>{b.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{b.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className={j ? '' : 'b'}>{c}</td>)}</tr>)}</tbody></table>{b.note && <p className="mute">{b.note}</p>}</section>;
  if (b.k === 'say') return <section className="card stack s"><h3>{b.h}</h3>{b.p && <p className="mute">{b.p}</p>}<div style={{ display: 'grid', gap: 8, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 220px), 1fr))' }}>{b.items.map(([z, p, v]) => <button key={z} className="sunk row" style={{ width: '100%' }} onClick={() => playPy(z, p.split('.'))}><span className="zh" style={{ fontSize: 32 }}>{z}</span><span><Py p={p.split('.')} cls="b" /><br /><span className="mute">{v}</span></span></button>)}</div></section>;
  if (b.k === 'strokes') return <section className="card stack s"><h3>{b.h}</h3>{b.p && <p className="mute">{b.p}</p>}<div className="cells" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))' }}>{b.items.map((x) => <div key={x.name} className="stack s"><Stroke c={x.c} size={130} onClick /><p><b>{x.name}</b><br /><span className="mute">{x.how}</span></p></div>)}</div></section>;
  if (b.k === 'order') return <section className="card stack s"><h3>{b.h}</h3><div className="grid2" style={{ gap: 12 }}>{b.items.map((x) => <div key={x.rule} className="sunk row"><Stroke c={x.c} size={92} onClick /><p className="grow"><b>{x.rule}</b><br />{x.how}</p></div>)}</div></section>;
  return <section className="card stack s"><h3>{b.h}</h3>{b.p && <p className="mute">{b.p}</p>}<div style={{ display: 'grid', gap: 10, gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))' }}>{b.items.map(([r, n, v, e]) => <div key={r} className="sunk row"><span className="zh" style={{ fontSize: 38, width: 46 }}>{r}</span><p className="grow"><b>{n}</b>: {v}<br /><span className="mute">{e}</span></p></div>)}</div></section>;
}
export const StarterBlocks = ({ S }: { S: Starter }) => <div className="stack">{S.blocks.map((b, i) => <One key={i} b={b} />)}</div>;
