import { useEffect, useMemo, useState } from 'react';
import { BookmarkSimple, CheckCircle, Play, X } from '@phosphor-icons/react';
import { READS, lookup } from '../lib/data';
import { decode } from '../lib/text';
import { playSeq, stop } from '../lib/audio';
import { finishUnit, logAnswer, saveSent, useStore } from '../lib/store';
import { lessonLabel } from '../lib/plan';
import { addCard } from '../lib/srs';
import { ExView } from '../ui/ExView';
import { starterQuiz } from '../lib/exercises';
import { SaySent, Sent, WordRow } from '../ui/kit';

export function Library() {
  const s = useStore((x) => x); const learned = (l: string) => !!s.units[l + ':w2'] || !!s.units[l + ':t'];
  return <div className="stack l"><div className="stack s"><h1>Thư viện đọc</h1><p className="mute" style={{ maxWidth: '62ch' }}>Bài đọc ngắn viết bằng từ trong các bài học. Đọc hiểu trước, rồi nghe và đọc theo.</p></div>
    <div className="pairg">{READS.map((r) => { const ok = !!s.units['doc-' + r.id]; return <a key={r.id} className="card stack s lift" href={`#/doc/${r.id}`}><span className="row sp"><span className="tag n">{r.k}</span>{ok && <CheckCircle size={26} weight="fill" className="jade" aria-label="Đã đọc" />}</span><b style={{ fontSize: 21 }}>{r.t}</b><span className="mute">{r.lines.length} câu, {learned(r.l) ? 'vừa sức bạn' : `nên học tới ${lessonLabel(r.l)}`}</span></a>; })}</div></div>;
}
export function Reading({ id }: { id: string }) {
  const r = READS.find((x) => x.id === id); const s = useStore((x) => x); const [on, setOn] = useState(-1); const [vi, setVi] = useState(false); const [q, setQ] = useState(-1); const [ok, setOk] = useState(0); useEffect(() => () => stop(), []);
  const fresh = useMemo(() => { if (!r) return []; const m = new Map(r.lines.flatMap(([z]) => decode(z)).filter((k) => k.p.length).map((k) => lookup(k.t, k.p)).filter(Boolean).map((w) => [w!.id, w!])); return [...m.values()].filter((w) => !s.cards[w.id]); }, [id]);
  if (!r) return <p>Không có bài này. <a className="jade b" href="#/doc">Về thư viện</a></p>;
  if (q >= 0 && q < r.qs.length) return <div className="runner"><header className="run-top"><button className="ib" aria-label="Quay lại bài đọc" onClick={() => setQ(-1)}><X size={24} weight="bold" /></button><b className="grow">{r.t}</b><span className="mute">{q + 1}/{r.qs.length}</span></header><ExView key={q} e={{ ...starterQuiz(r.qs[q]), skill: 'read' }} onNext={(x) => { if (x) setOk(ok + 1); if (q + 1 >= r.qs.length) { finishUnit('doc-' + r.id, (ok + (x ? 1 : 0)) / r.qs.length); logAnswer('read', true); } setQ(q + 1); }} /></div>;
  const i = READS.indexOf(r), nx = READS[i + 1];
  return <div className="stack l" style={{ maxWidth: 780 }}><header className="stack s"><p className="mute"><a className="jade b" href="#/doc">Thư viện đọc</a> · {r.k}, {lessonLabel(r.l)}</p><h1>{r.t}</h1><div className="row w"><button className="btn s p" onClick={() => playSeq(r.lines.map(([z]) => [z, undefined]), setOn).then(() => setOn(-1))}><Play size={18} weight="fill" />Nghe cả bài</button><button className="btn s" aria-pressed={vi} onClick={() => setVi(!vi)}>{vi ? 'Che nghĩa' : 'Hiện nghĩa'}</button></div></header>
    {q >= r.qs.length && <p className="card jade b">Đúng {ok}/{r.qs.length} câu. {ok === r.qs.length ? 'Bạn hiểu cả bài rồi!' : 'Đọc lại đoạn liên quan rồi thử lại nhé.'}</p>}
    <section className="card stack">{r.lines.map(([z, v], j) => { const sv = s.saved.some((x) => x[0] === z); return <div key={j} className="row top" style={{ borderRadius: 12, background: on === j ? 'var(--jade-soft)' : undefined, padding: 4 }}><div className="grow"><Sent s={z} size={2} />{vi && <p className="mute">{v}</p>}</div><button className="ib" aria-label={sv ? 'Bỏ lưu câu này' : 'Lưu câu này'} aria-pressed={sv} onClick={() => saveSent(z, v)}><BookmarkSimple size={24} weight={sv ? 'fill' : 'duotone'} /></button><SaySent s={z} /></div>; })}</section>
    {fresh.length > 0 && <section className="stack s"><div className="row sp w"><h2>Từ bạn chưa học ({fresh.length})</h2><button className="btn s" onClick={() => fresh.forEach((w) => addCard(w.id))}>Đưa hết vào lịch ôn</button></div><div className="list">{fresh.map((w) => <WordRow key={w.id} w={w} />)}</div></section>}
    <div className="row w"><button className="btn p" onClick={() => { setOk(0); setQ(0); }}>Trả lời {r.qs.length} câu hỏi</button>{nx && <a className="btn line" href={`#/doc/${nx.id}`}>Bài tiếp: {nx.t}</a>}</div></div>;
}
