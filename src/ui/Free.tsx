import { useEffect, useState } from 'react';
import { CheckCircle, Circle, Keyboard, Lightbulb, Microphone } from '@phosphor-icons/react';
import { loadChars } from '../lib/data';
import { decode, isHan, surface } from '../lib/text';
import { checkFree, hanOnly } from '../lib/check';
import { sentUrl } from '../lib/audio';
import { getState } from '../lib/store';
import { SaySent, Sent } from './kit';
import { Speaker } from './Speaker';
import { charsFor } from '../lib/han';

export type FreeResult = { ok: boolean; hint: boolean; text: string };
/** Người học tự tạo câu trả lời. Đủ ý là đúng, không cần trùng câu mẫu. */
export function FreeAnswer({ q, zh, vi, need, hint, ck, role, onDone }: { q: string; zh: string; vi: string; need: string[][]; hint: string; ck?: string; role?: string; onDone: (r: FreeResult) => void }) {
  const [mode, setMode] = useState<'type' | 'say'>('type'); const [txt, setTxt] = useState(''); const [tip, setTip] = useState(0); const [v, setV] = useState<ReturnType<typeof checkFree> | null>(null); const [open, setOpen] = useState(false); const [py, setPy] = useState<Map<string, { py: string }> | null>(null); const [res, setRes] = useState<FreeResult | null>(null);
  useEffect(() => { loadChars().then((x) => setPy(x.map)).catch(() => {}); }, []);
  const pyOf = (c: string) => (py?.get(c)?.py || '').split(/[ ,/]/)[0]; const quiet = getState().profile.quiet; const toks = decode(zh);
  const done = (r: FreeResult) => { setRes(r); setOpen(true); onDone(r); };
  const check = () => { const r = checkFree(txt, zh, need, pyOf); setV(r); if (r.ok) done({ ok: true, hint: tip > 0, text: txt.trim() }); else setTip(Math.max(tip, 1)); };
  return <div className="stack">
    <p style={{ fontSize: 22, fontWeight: 600 }}>{q}</p>
    {!res && !quiet && <div className="seg" role="tablist"><button role="tab" aria-selected={mode === 'type'} className={mode === 'type' ? 'on' : ''} onClick={() => setMode('type')}><Keyboard size={20} weight="bold" style={{ verticalAlign: -4 }} /> Gõ</button><button role="tab" aria-selected={mode === 'say'} className={mode === 'say' ? 'on' : ''} onClick={() => setMode('say')}><Microphone size={20} weight="bold" style={{ verticalAlign: -4 }} /> Nói</button></div>}
    {!res && mode === 'type' && <form className="stack s" onSubmit={(e) => { e.preventDefault(); if (txt.trim()) check(); }}><textarea className="ta" autoCapitalize="off" autoCorrect="off" spellCheck={false} lang="zh-CN" placeholder="Gõ chữ Hán hoặc pinyin, vd: ni hao" aria-label="Câu trả lời của bạn" value={txt} onChange={(e) => { setTxt(e.target.value); setV(null); }} /><div className="row w"><button className="btn p s" disabled={!txt.trim()}>Kiểm tra</button><Tips /></div></form>}
    {!res && mode === 'say' && <div className="stack s"><p className="mute">Nói to câu của bạn trước. Nói xong mới mở câu mẫu để so.</p><div className="row w">{!open ? <button className="btn p s" onClick={() => setOpen(true)}>Tôi nói xong rồi</button> : <><button className="btn p s" onClick={() => done({ ok: true, hint: tip > 0, text: 'đã nói' })}>Đủ ý</button><button className="btn s" onClick={() => done({ ok: true, hint: true, text: 'đã nói, còn thiếu ý' })}>Thiếu một ý</button><button className="btn s" onClick={() => done({ ok: false, hint: true, text: '' })}>Chưa nói được</button></>}{!open && <Tips />}</div></div>}
    {tip > 0 && !res && <p className="sunk"><b className="jade">Gợi ý:</b> {hint}</p>}
    {v && !v.ok && !res && <div className="wrongfix ideas" role="status"><p><b className="red">Còn thiếu ý.</b> Bạn có {v.hit}/{need.length} ý cần nói.</p>{need.map((g, i) => { const miss = v.miss.includes(g); return <p key={i}>{miss ? <Circle size={20} className="red" /> : <CheckCircle size={20} weight="fill" className="jade" />}{miss ? (tip > 1 ? <span className="zh" style={{ fontSize: 21 }}>{g[0]}</span> : `Ý thứ ${i + 1} chưa có`) : <span className="zh" style={{ fontSize: 21 }}>{g.find((a) => hanOnly(txt).includes(a)) || g[0]}</span>}</p>; })}<div className="row w">{tip < 2 && <button className="btn s" onClick={() => setTip(2)}>Cho tôi từ khóa</button>}<button className="btn s" onClick={() => done({ ok: false, hint: true, text: txt.trim() })}>Xem câu mẫu</button></div></div>}
    {open && <div className="card stack s">{res && <p className={`b ${res.ok ? 'jade' : ''}`}>{res.ok ? (v?.exact ? 'Trùng với câu mẫu.' : res.hint ? 'Đủ ý, có dùng gợi ý. Câu tương tự sẽ quay lại sớm.' : 'Đủ ý. Bạn tự trả lời được!') : 'Đọc to câu mẫu ba lần, câu này sẽ quay lại sớm.'}</p>}{res?.text && /[\u3400-\u9fff]|^[a-z]/i.test(res.text) && !res.text.startsWith('đã') && <p className="mute">Câu của bạn: {res.text}</p>}<p className="mute">Một cách nói:</p><div className="row"><div className="grow"><Sent s={zh} py size={2} /><p className="mute" style={{ marginTop: 4 }}>{vi}</p></div><SaySent s={zh} role={role} /></div>{ck && <p><b>Tự kiểm tra:</b> {ck}</p>}{res && !quiet && <details className="how-d"><summary>Đọc câu mẫu để máy chấm phát âm</summary><Speaker syls={surface(toks).flat()} chars={toks.flatMap((k) => (k.p.length ? charsFor(k.t, k.p.length) : []))} refUrl={sentUrl(zh, role)} /></details>}</div>}
  </div>;
  function Tips() { return tip < 1 ? <button type="button" className="btn s" onClick={() => setTip(1)}><Lightbulb size={18} weight="bold" />Gợi ý</button> : null; }
}
export { isHan };
