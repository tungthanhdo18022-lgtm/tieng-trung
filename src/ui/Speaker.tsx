import { useEffect, useRef, useState } from 'react';
import { ArrowsLeftRight, Microphone, Play, SpeakerHigh, Stop, Trash } from '@phosphor-icons/react';
import { advise, finLabel, finOf, iniOf, TONES } from '../content/sounds';
import { mark, markWord } from '../lib/text';
import { twin } from '../lib/asr-core.mjs';
import { judge, judgeFlow, loadVoice, record, refPitch, type Pitch, type Rec, type Result, type SylScore } from '../lib/voice';
import type { Flow } from '../lib/flow';
import { logAnswer, logMisread, logSound, logSpeak } from '../lib/store';
import { playFiles, stop } from '../lib/audio';
import { SaySyl, ToneCurve } from './kit';

const line = (st: (number | null)[], W: number, H: number, lo: number, hi: number) => { const i0 = st.findIndex((v) => v != null); let i1 = st.length - 1; while (i1 > 0 && st[i1] == null) i1--; const n = Math.max(1, i1 - i0); let d = '', up = true; for (let i = i0; i <= i1; i++) { const v = st[i]; if (v == null) { up = true; continue; } d += `${up ? 'M' : 'L'}${(8 + ((i - i0) / n) * (W - 16)).toFixed(1)} ${(H - 8 - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * (H - 16)).toFixed(1)}`; up = false; } return d; };
export function PitchChart({ me, ref: r }: { me?: Pitch; ref?: Pitch }) {
  const all = [...(me?.st || []), ...(r?.st || [])].filter((v): v is number => v != null).sort((a, b) => a - b); if (all.length < 6) return null; const lo = Math.min(-5, all[Math.floor(all.length * 0.03)] - 1), hi = Math.max(5, all[Math.floor(all.length * 0.97)] + 1), W = 460, H = 130;
  return <figure style={{ width: '100%', maxWidth: 620, margin: '0 auto' }}><svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Đường giọng của bạn so với mẫu" style={{ background: 'var(--sunk)', borderRadius: 14, display: 'block' }}><path d={`M8 ${H / 2}H${W - 8}`} stroke="var(--line)" strokeDasharray="4 6" />{r && <path d={line(r.st, W, H, lo, hi)} fill="none" stroke="var(--jade)" strokeWidth="9" strokeOpacity=".32" strokeLinecap="round" strokeLinejoin="round" />}{me && <path d={line(me.st, W, H, lo, hi)} fill="none" stroke="var(--pri-3)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />}</svg>
    <figcaption className="row small mute" style={{ marginTop: 6, justifyContent: 'center', gap: 18 }}><span><b className="jade">▬</b> Mẫu</span><span><b style={{ color: 'var(--pri-3)' }}>▬</b> Giọng bạn</span></figcaption></figure>;
}
const cls = (n: number) => (n >= 78 ? 'g' : n >= 55 ? 'm' : 'b');
export function Detail({ s }: { s: SylScore }) {
  const L: { k: string; name: string; v: number; txt: string; ex?: string }[] = [];
  if (s.i) L.push({ k: 'i', name: `Phụ âm đầu ${s.i}`, v: s.si, txt: s.si >= 78 ? 'Chuẩn.' : `Máy nghe giống ${s.hi ? `âm "${s.hi}"` : 'không có phụ âm đầu'}. ${advise('i', s.i, s.hi)}`, ex: iniOf(s.i)?.ex[0] });
  L.push({ k: 'f', name: `Vần ${finLabel(s.f)}`, v: s.sf, txt: s.sf >= 78 ? 'Chuẩn.' : `Máy nghe giống vần "${finLabel(s.hf)}". ${advise('f', s.f, s.hf)}${twin(s.f, s.hf) ? ' Máy phân biệt n với ng chưa thật chắc, hãy nghe mẫu rồi tự so.' : ''}`, ex: finOf(s.f)?.ex[0] });
  L.push({ k: 't', name: TONES[s.t - 1].name, v: s.st, txt: s.st >= 78 ? 'Chuẩn.' : `Máy nghe giống ${TONES[s.ht - 1]?.name.toLowerCase()}. ${advise('t', String(s.t), String(s.ht))}` });
  return <div className="stack s">{L.sort((a, b) => a.v - b.v).map((x) => <div key={x.k} className="sunk"><div className="row sp"><b>{x.name}</b><b className={x.v >= 78 ? 'jade' : x.v >= 55 ? '' : 'red'}>{x.v}</b></div><div className="row top"><p className="grow">{x.txt}</p>{x.v < 78 && x.k === 't' && <ToneCurve t={s.t} w={54} />}{x.v < 78 && x.ex && <SaySyl s={x.ex} />}</div></div>)}</div>;
}
/** Ô thu âm + chấm điểm + hướng dẫn sửa. syls: âm tiết đã biến điệu. along: mẫu phát trong lúc thu để nói đuổi. sizes: số âm tiết mỗi cụm, có thì nhận xét thêm nhịp nói và chỉ nêu một điều cần sửa. */
export function Speaker({ syls, chars, refUrl, onResult, auto, along, sizes }: { syls: string[]; chars?: string[]; refUrl?: string; onResult?: (r: Result) => void; auto?: boolean; along?: boolean; sizes?: number[] }) {
  const [st, set] = useState<'idle' | 'rec' | 'think'>('idle'); const [err, setErr] = useState(''); const [out, setOut] = useState<{ r: Result; me: Pitch; ref?: Pitch; url: string; flow?: Flow } | null>(null); const [wrongNote, setWrongNote] = useState(false); const [sel, setSel] = useState(0); const rec = useRef<Rec | null>(null); const btn = useRef<HTMLButtonElement>(null); const live = useRef(true); const key = syls.join('.');
  // đang phát gì: 'ref' mẫu, 'me' giọng mình, 'cmp' so hai giọng (step 0 mẫu, 1 giọng mình)
  const [now, setNow] = useState<{ k: 'ref' | 'me' | 'cmp'; i: number } | null>(null); const quit = useRef(() => {});
  const hear = (k: 'ref' | 'me' | 'cmp', me: string) => { if (now?.k === k) return quit.current(); const u = k === 'me' ? [me] : k === 'ref' ? [refUrl!] : [refUrl!, me]; let mine = true; const halt = playFiles(u, (i) => { if (mine && live.current) setNow(i < 0 ? (c) => (c?.k === k ? null : c) : { k, i }); }); quit.current = () => { halt(); mine = false; if (live.current) setNow(null); }; };
  const said = now ? (now.k === 'me' || now.i === 1 ? 'Đang phát giọng của bạn' : 'Đang phát giọng mẫu') : '';
  useEffect(() => { live.current = true; loadVoice().catch(() => {}); return () => { live.current = false; rec.current?.cancel(); quit.current(); }; }, []);
  useEffect(() => { setOut(null); setErr(''); set('idle'); rec.current?.cancel(); rec.current = null; return () => quit.current(); }, [key]);
  const start = async () => {
    if (st === 'rec') return rec.current?.stop(); if (st === 'think') return; stop(); setErr(''); setOut(null);
    try {
      set('rec'); const r = await record((along ? 5 : 3) + syls.length * 0.75, (v) => btn.current?.style.setProperty('--lv', String(v))); if (!live.current) return r.cancel(); rec.current = r; if (along && refUrl) playFiles([refUrl], () => {}); const a = await r.done; if (along) stop(); rec.current = null; if (!live.current) return; if (!a) { set('idle'); return setErr('Chưa thu được tiếng. Hãy thử lại, nói gần micro hơn.'); }
      set('think'); const [j, ref] = await Promise.all([judge(a.x, syls), refUrl ? refPitch(refUrl) : undefined]); if (!live.current) return; set('idle');
      if (!j) return setErr('Máy gần như không nghe thấy gì. Nói to hơn một chút, cách micro khoảng một gang tay.');
      if (!j.r.ok) return setErr(j.r.why === 'short' ? 'Bạn nói quá nhanh hoặc quá ngắn. Hãy đọc chậm, rõ từng âm.' : 'Máy nghe không giống câu này. Hãy nghe mẫu rồi đọc lại cả câu, chậm rãi.');
      logSpeak(); logAnswer('speak', j.r.total >= 70); j.r.syl.forEach((s) => { if (s.i) logSound('i:' + s.i, s.si >= 65); logSound('f:' + s.f, s.sf >= 65); logSound('t:' + s.t, s.st >= 65); });
      const w = j.r.syl.reduce((m, s, i, arr) => (s.score < arr[m].score ? i : m), 0); const fl = sizes && refUrl ? await judgeFlow(a.x, j.r, syls, refUrl, sizes, chars?.length === syls.length ? chars : syls.map(mark), !!along) : undefined; if (!live.current) return; setWrongNote(false); setSel(w); setOut({ r: j.r, me: j.pitch, ref, url: a.url, flow: fl }); onResult?.(j.r);
    } catch (e: any) { if (!live.current) return; set('idle'); setErr(e?.name === 'NotAllowedError' ? 'Bạn chưa cho phép dùng micro. Bấm vào biểu tượng ổ khóa cạnh địa chỉ web, bật Micro rồi thử lại.' : e?.message === 'nomic' || e?.name === 'NotFoundError' ? 'Thiết bị này không có micro hoặc trình duyệt không hỗ trợ thu âm. Bạn vẫn có thể nghe mẫu và nhại theo.' : 'Không thu âm được. Hãy tải lại trang rồi thử lại.'); }
  };
  useEffect(() => { if (auto) btn.current?.focus(); }, [key]);
  const r = out?.r, s = r?.syl[sel];
  return <div className="stack" style={{ justifyItems: 'center' }}>
    <button ref={btn} type="button" className={`mic${st === 'rec' ? ' rec' : ''}`} onClick={start} aria-label={st === 'rec' ? 'Dừng thu' : 'Bấm để nói'} disabled={st === 'think'}>{st === 'rec' ? <Stop size={38} weight="fill" /> : <Microphone size={42} weight="fill" />}</button>
    <p className="mute c" aria-live="polite">{st === 'rec' ? (along ? 'Mẫu đang phát, nói theo sau một nhịp' : 'Đang nghe... nói xong máy tự dừng') : st === 'think' ? 'Đang chấm...' : out ? 'Bấm để đọc lại' : 'Bấm rồi đọc to'}</p>
    {err && <p className="sunk c" role="alert">{err}</p>}
    {r && out && s && <div className="stack" style={{ width: '100%' }}>
      <div className="row" style={{ justifyContent: 'center', gap: 18 }}><span className={`score ${r.total >= 78 ? 'jade' : r.total >= 55 ? '' : 'red'}`}>{r.total}</span><div><p className="b" style={{ fontSize: 21 }}>{r.total >= 90 ? 'Rất chuẩn!' : r.total >= 78 ? 'Tốt, người Trung hiểu ngay' : r.total >= 55 ? 'Nghe được, còn chỗ cần sửa' : 'Chưa rõ, xem cách sửa bên dưới'}</p><p className="mute small">Bản thu chỉ nằm trên máy bạn, rời trang là mất.</p></div></div>
      <div className="stack s" style={{ justifyItems: 'center' }}><div className="row w" style={{ justifyContent: 'center' }}>
        {refUrl && <button className={`btn s${now?.k === 'ref' ? ' p' : ''}`} onClick={() => hear('ref', out.url)}>{now?.k === 'ref' ? <Stop size={18} weight="fill" /> : <SpeakerHigh size={18} weight="fill" />}Nghe mẫu</button>}
        <button className={`btn s${now?.k === 'me' ? ' p' : ''}`} onClick={() => hear('me', out.url)}>{now?.k === 'me' ? <Stop size={18} weight="fill" /> : <Play size={18} weight="fill" />}Giọng mình</button>
        {refUrl && <button className={`btn s${now?.k === 'cmp' ? ' p' : ''}`} onClick={() => hear('cmp', out.url)}>{now?.k === 'cmp' ? <Stop size={18} weight="fill" /> : <ArrowsLeftRight size={18} weight="bold" />}So hai giọng</button>}
        <button className="btn s line" onClick={() => { quit.current(); URL.revokeObjectURL(out.url); setOut(null); }}><Trash size={18} weight="bold" />Xóa bản thu</button></div>
        <p className="mute small" aria-live="polite" style={{ minHeight: 20 }}>{said || (refUrl ? '"So hai giọng" phát mẫu trước, rồi đến giọng bạn.' : '')}</p></div>
      {out.flow && !wrongNote && <div className={out.flow.k === 'ok' ? 'sunk' : 'wrongfix'}><p><b className={out.flow.k === 'ok' ? 'jade' : 'red'}>{out.flow.k === 'ok' ? 'Nhịp tốt.' : 'Lượt sau sửa một điều:'}</b> {out.flow.txt}</p>{out.flow.k !== 'ok' && out.flow.k !== 'leak' && <button className="pri b" style={{ minHeight: 40 }} onClick={() => { logMisread(); setWrongNote(true); }}>Nhận xét này không đúng</button>}</div>}
      {wrongNote && <p className="sunk" role="status">Đã bỏ nhận xét đó. Hãy nghe "So hai giọng" và tin tai bạn hơn.</p>}
      <div className="syls">{r.syl.map((x, i) => <button key={i} className={`syl ${cls(x.score)}${sel === i ? ' sel' : ''}`} onClick={() => setSel(i)} aria-pressed={sel === i}>{chars?.[i] && <span className="zh" style={{ fontSize: 28 }}>{chars[i]}</span>}<span className={`b t${x.t}`}>{mark(x.syl)}</span><span className="small mute">{x.score}</span></button>)}</div>
      <PitchChart me={out.me} ref={out.ref} />
      {sizes ? <details className="how-d"><summary>Cách sửa âm {markWord([s.syl])}</summary><Detail s={s} /></details> : <div><p className="b" style={{ marginBottom: 8 }}>Cách sửa âm {markWord([s.syl])}</p><Detail s={s} /></div>}
    </div>}
  </div>;
}
