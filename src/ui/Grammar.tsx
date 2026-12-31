import { useMemo, useState } from 'react';
import { ArrowCounterClockwise, Check, Lightbulb } from '@phosphor-icons/react';
import type { Grammar } from '../lib/data';
import { decode, plain, shuffle, type Tok } from '../lib/text';
import { ding, playSent } from '../lib/audio';
import { logAnswer } from '../lib/store';
import { Rich, SaySent, Sent } from './kit';
import { mark, toneOf } from '../lib/text';
import { compareOrder, orders } from '../lib/check';

const enc = (k: Tok) => (k.p.length ? `${k.t}|${k.p.join('.')}` : k.t);
export const TokFace = ({ k }: { k: Tok }) => <><span className="py">{k.p.map((x, i) => <span key={i} className={`t${toneOf(x)}`}>{mark(x)}</span>)}</span><span className="zh" lang="zh-CN">{k.t}</span></>;
/** Ghép câu bằng cách bấm từng từ. Sai lần đầu: chỉ ra chỗ sai và cho sửa. Sai lần hai mới hiện đáp án. */
export function BuildSentence({ zh, vi, hint, onDone, small }: { zh: string; vi: string; hint?: string; onDone?: (ok: boolean, mine: string, hinted: boolean) => void; small?: boolean }) {
  const toks = useMemo(() => decode(zh), [zh]); const words = toks.filter((k) => k.p.length); const [bank] = useState(() => { let b = shuffle(words.map((k, i) => ({ k, i }))); if (words.length > 2) for (let n = 0; n < 5 && b.every((x, j) => x.i === j); n++) b = shuffle(b); return b; }); const [pick, setPick] = useState<number[]>([]); const [res, setRes] = useState<null | boolean>(null); const [tip, setTip] = useState(false); const [bad, setBad] = useState<{ at: number; want: string } | null>(null); const [tries, setTries] = useState(0);
  const alts = useMemo(() => orders(toks), [toks]);
  const check = () => { const mine = pick.map((i) => bank[i].k.t); const c = compareOrder(mine, toks); ding(c.ok); if (!c.ok && tries === 0) { setTries(1); setBad({ at: c.at, want: c.want }); return; }
    setBad(null); setRes(c.ok); if (c.ok) playSent(zh); const h = tries > 0 || tip; if (onDone) onDone(c.ok, mine.join(''), h); else logAnswer('order', c.ok, [], h); };
  const touch = (p: number[]) => { setPick(p); setBad(null); };
  return <div className="stack"><p style={{ fontSize: small ? 19 : 22, fontWeight: 500 }}>{vi}</p>
    <div className="chipz slot" aria-label="Câu của bạn">{pick.map((i, j) => <button key={i} className={`chip${bad && j >= bad.at ? ' off' : ''}`} onClick={() => res == null && touch(pick.filter((_, x) => x !== j))}><TokFace k={bank[i].k} /></button>)}{!pick.length && <span className="mute" style={{ alignSelf: 'center', paddingLeft: 6 }}>Bấm các từ bên dưới theo đúng thứ tự</span>}</div>
    {bad && <div className="wrongfix" role="status"><p><b className="red">Chưa đúng.</b> {bad.at > 0 ? `${bad.at} từ đầu đã đúng.` : 'Sai ngay từ đầu câu.'} Vị trí thứ {bad.at + 1} phải là <span className="zh" style={{ fontSize: 22 }}>{bad.want}</span>. Bấm vào từ sai để bỏ ra rồi xếp lại.</p>{hint && <p>{hint}</p>}</div>}
    {res == null && <div className="chipz">{bank.map((x, i) => <button key={i} className="chip" disabled={pick.includes(i)} onClick={() => touch([...pick, i])}><TokFace k={x.k} /></button>)}</div>}
    {res == null ? <div className="row w"><button className="btn p s" disabled={pick.length !== bank.length || !!bad} onClick={check}><Check size={18} weight="bold" />Kiểm tra</button>{hint && !tip && !bad && <button className="btn s" onClick={() => setTip(true)}><Lightbulb size={18} weight="bold" />Gợi ý</button>}{pick.length > 0 && <button className="btn s line" onClick={() => touch([])}>Xếp lại</button>}</div>
      : !onDone && <div className={res ? 'sunk stack s' : 'wrongfix'} role="status"><p className={`b ${res ? 'jade' : 'red'}`}>{res ? (tries ? 'Đúng rồi, bạn đã tự sửa được!' : 'Đúng rồi! Đọc to câu này hai lần.') : 'Chưa đúng. Câu đúng là:'}</p>{!res && <div className="row"><div className="grow"><Sent s={zh} py /></div><SaySent s={zh} /></div>}{hint && <p>{hint}</p>}{alts.length > 1 && <p>Cách khác cũng đúng: <span className="zh" style={{ fontSize: 21 }}>{alts[1].join('')}</span></p>}<div><button className="btn s" onClick={() => { setPick([]); setRes(null); setTries(0); setBad(null); }}><ArrowCounterClockwise size={18} weight="bold" />Làm lại</button></div></div>}
    {tip && res == null && !bad && <p className="sunk">{hint}</p>}
  </div>;
}
const FORM = ['Khẳng định', 'Phủ định', 'Câu hỏi'];
export function GrammarPoint({ g, n, drills = true }: { g: Grammar; n?: number; drills?: boolean }) {
  return <article className="card stack" style={{ gap: 22 }}>
    <header><h2>{g.t}</h2>{n != null && null}<p className="tag" style={{ marginTop: 8, whiteSpace: 'normal', padding: '5px 13px', fontSize: 17 }}>{g.f}</p></header>
    <Rich t={g.d} />
    {g.blocks.length > 0 && <section className="stack s"><h3>Ghép câu như xếp hình</h3><div className="blk">{g.blocks.map(([r, z, v], i) => <div key={i} className={`c${i % 4}`}><span>{r}</span>{decode(z).some((k) => k.p.length) ? <Sent s={z} py tap={false} center /> : <span className="zh">{plain(z)}</span>}<span className="small">{v === '-' ? '\u00a0' : v}</span></div>)}</div></section>}
    {g.forms.some(Boolean) && <section className="stack s"><h3>Ba dạng của mẫu câu</h3>{g.forms.map((f, i) => f && <div key={i} className="sunk row"><div className="grow"><p className="small b mute">{FORM[i]}</p><Sent s={f[0]} py /><p className="mute">{f[1]}</p></div><SaySent s={f[0]} /></div>)}</section>}
    <section className="stack s"><h3>Ví dụ</h3>{g.ex.map(([z, vi], i) => <div key={i} className="row"><div className="grow"><Sent s={z} /><p className="mute">{vi}</p></div><SaySent s={z} /></div>)}</section>
    {g.bad.map(([b, ok, why], i) => <section key={i} className="wrongfix"><p className="b red">Người Việt hay sai</p><p><s className="zh" style={{ fontSize: 22 }}>{b}</s></p><div className="row"><div className="grow"><Sent s={ok} py /></div><SaySent s={ok} /></div><p>{why}</p></section>)}
    {drills && g.drills.length > 0 && <section className="stack" style={{ gap: 26 }}><h3>Thực hành ngay: dịch sang tiếng Trung</h3>{g.drills.map((d) => <BuildSentence key={d.zh} zh={d.zh} vi={d.vi} hint={d.h} small />)}</section>}
  </article>;
}
export { enc as encodeTok };
