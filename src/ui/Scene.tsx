import { useEffect, useRef, useState } from 'react';
import { ArrowsDownUp, Eye } from '@phosphor-icons/react';
import type { Scene } from '../lib/data';
import { decode, surface } from '../lib/text';
import { charsFor } from '../lib/han';
import { playSent, sentUrl } from '../lib/audio';
import { autoplayOn, getState, logAnswer, logProof, scheduleAgain } from '../lib/store';
import { SaySent, Sent } from './kit';
import { FreeAnswer } from './Free';
import { Speaker } from './Speaker';

export const CAST: Record<string, [string, string]> = { M: ['Minh', 'k3'], L: ['Lý Nguyệt', 'k1'], W: ['Cô Vương', 'k2'], N: ['Lan', 'k1'], S: ['Nhân viên', ''], T: ['Tài xế', ''], Y: ['Bác sĩ', 'k2'], A: ['Bạn', 'k1'], B: ['Người kia', 'k3'] };
export const STAGE = ['Chưa gặp', 'Đã gặp', 'Làm được khi có gợi ý', 'Tự làm được', 'Nhớ lại ở lần sau'];
export const Stage = ({ n }: { n: number }) => <span className="stage" role="img" aria-label={STAGE[n]}>{[1, 2, 3, 4].map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}</span>;
/** Đóng vai một nhiệm vụ: nghe trước, tự trả lời, rồi đổi vai để hỏi */
export function SceneView({ sc, onDone }: { sc: Scene; onDone?: (ok: boolean, hint: boolean) => void }) {
  const [i, setI] = useState(0); const [ans, setAns] = useState<{ ok: boolean; hint: boolean } | null>(null); const all = useRef<{ ok: boolean; hint: boolean }[]>([]); const [read, setRead] = useState(false); const [end, setEnd] = useState(false); const [swap, setSwap] = useState(false); const t = sc.turns[i]; const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (end || swap) return; setRead(false); box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (!autoplayOn()) return; const h = setTimeout(() => playSent(t.say, t.r), 450); return () => clearTimeout(h); }, [i, end, swap]);
  const next = () => { setAns(null); if (i + 1 < sc.turns.length) { setI(i + 1); return; } const ok = all.current.every((x) => x.ok), hint = all.current.some((x) => x.hint); logProof(sc.id, ok, hint, ''); scheduleAgain(sc.id, ok, hint); setEnd(true); onDone?.(ok, hint); };
  if (swap) return <Swap sc={sc} back={() => setSwap(false)} />;
  if (end) { const ok = all.current.every((x) => x.ok), hint = all.current.some((x) => x.hint), st = getState().nv[sc.id]; return <div className="stack"><h2>{ok ? (hint ? 'Bạn làm được khi có gợi ý' : 'Bạn tự làm được nhiệm vụ này') : 'Còn câu chưa trả lời được'}</h2><Stage n={st?.st || 1} /><p><b>Dấu hiệu làm được:</b> {sc.ev}</p><p className="mute">{ok && !hint ? 'Vài ngày nữa web sẽ hỏi lại để xem bạn còn nhớ không.' : 'Ngày mai web sẽ cho bạn thử lại tình huống này.'}</p><div className="row w"><button className="btn s" onClick={() => setSwap(true)}><ArrowsDownUp size={18} weight="bold" />Đổi vai: bạn hỏi</button><button className="btn s line" onClick={() => { all.current = []; setI(0); setEnd(false); }}>Làm lại</button></div></div>; }
  return <div className="stack"><header className="stack s"><h1>{sc.t}</h1><p>{sc.ctx}</p></header>
    {sc.turns.slice(0, i).map((x, j) => <div key={j} className="stack s" style={{ opacity: .75 }}><div className="say"><div className={`ava ${CAST[x.r]?.[1] || ''}`}>{(CAST[x.r]?.[0] || 'N')[0]}</div><div className="bub"><Sent s={x.say} /></div></div><div className="say me"><div className="bub"><Sent s={x.zh} /></div></div></div>)}
    <div ref={box} className="say"><div className={`ava ${CAST[t.r]?.[1] || ''}`}>{(CAST[t.r]?.[0] || 'N')[0]}</div><div className="bub on"><p className="small mute">{CAST[t.r]?.[0] || 'Người kia'}</p><div className="row"><div className="grow">{read || ans ? <><Sent s={t.say} /><p className="mute">{t.sv}</p></> : <button className="btn s" onClick={() => setRead(true)}><Eye size={18} weight="bold" />Hiện chữ</button>}</div><SaySent s={t.say} role={t.r} /></div></div></div>
    <div className="card"><FreeAnswer key={sc.id + i} q={t.q} zh={t.zh} vi={t.vi} need={t.need} hint={t.h} onDone={(r) => { const x = { ok: r.ok, hint: r.hint }; all.current[i] = x; logAnswer('free', r.ok, [], r.hint); setAns(x); }} /></div>
    {ans && <div><button className="btn p" onClick={next}>{i + 1 < sc.turns.length ? 'Nghe câu tiếp' : 'Xem kết quả'}</button></div>}</div>;
}
function Swap({ sc, back }: { sc: Scene; back: () => void }) {
  const [open, setOpen] = useState(0); const quiet = getState().profile.quiet;
  return <div className="stack"><div className="row sp w"><h2>Đổi vai: bạn hỏi</h2><button className="btn s" onClick={back}>Xong</button></div><p className="mute">Tự nói câu của người kia trước, rồi mở ra so.</p>{sc.turns.map((t, j) => { const k = decode(t.say); return <div key={j} className="card stack s"><p style={{ fontSize: 20 }}><b>Bạn nói:</b> {t.sv}</p>{open > j ? <><div className="row"><div className="grow"><Sent s={t.say} py /></div><SaySent s={t.say} role={t.r} /></div>{!quiet && <Speaker syls={surface(k).flat()} chars={k.flatMap((x) => (x.p.length ? charsFor(x.t, x.p.length) : []))} refUrl={sentUrl(t.say, t.r)} />}<div className="sunk row"><div className="grow"><p className="small mute">Người kia đáp</p><Sent s={t.zh} py /><p className="mute">{t.vi}</p></div><SaySent s={t.zh} /></div></> : j === open && <div><button className="btn s p" onClick={() => setOpen(open + 1)}>Tôi nói rồi, mở câu mẫu</button></div>}</div>; })}</div>;
}
