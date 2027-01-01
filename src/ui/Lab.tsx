import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Eye, Lightbulb, Play, Shuffle, SpeakerHigh, Stop, UserSound } from '@phosphor-icons/react';
import { lookup, loadChars, type LabForm, type LabScene } from '../lib/data';
import { decode, mark, markWord, plain, shuffle, surface, toneOf } from '../lib/text';
import { charsFor } from '../lib/han';
import { gradeDict, type DictRes } from '../lib/dict';
import { playSent, playTurns, sentUrl, stop } from '../lib/audio';
import { getState, logAnswer, logLab, scheduleAgain, useStore, type LabRun } from '../lib/store';
import { Seg, Sent } from './kit';
import { FreeAnswer } from './Free';
import { Speaker } from './Speaker';

export const LV = ['Chọn cụm', 'Điền một cụm', 'Gõ pinyin', 'Gõ chữ Hán']; const CAP = { both: 'Pinyin và chữ', han: 'Chỉ chữ', none: 'Ẩn chữ' } as const;
const STEPS: [number, string][] = [[0, '1. Nghe ý'], [1, '2. Nghe chép'], [2, '3. Nói đuổi'], [3, '4. Tự đáp'], [4, '5. Tổng kết']];
const hanOf = (u: string) => decode(u).filter((k) => k.p.length).map((k) => k.t).join('');
const pyOf = (u: string) => decode(u).filter((k) => k.p.length).map((k) => markWord(k.p)).join(' ');
const sylsOf = (s: string) => surface(decode(s)).flat(); const charOf = (s: string) => decode(s).flatMap((k) => (k.p.length ? charsFor(k.t, k.p.length) : []));
type Run = Omit<LabRun, 'd' | 'week'>;
const nextForm = (id: string) => { const r = (getState().lab[id] || []).filter((x) => !x.test).at(-1); return r ? (r.f === 0 ? 1 : 0) : Math.random() < 0.5 ? 0 : 1; };

/** Một tình huống, năm bước: hiểu ý, chép, nói theo, tự đáp, hẹn lần sau */
export function LabView({ sc }: { sc: LabScene }) {
  const [f, setF] = useState(() => nextForm(sc.id)); const [round, setRound] = useState(0);
  return <LabRunView key={`${sc.id}${f}${round}`} sc={sc} f={f} again={() => { setF(f === 0 ? 1 : 0); setRound(round + 1); window.scrollTo(0, 0); }} />;
}
function LabRunView({ sc, f, again }: { sc: LabScene; f: number; again: () => void }) {
  const F = sc.f[f]; const [step, setStep] = useState(0); const [pace, setPace] = useState(1); const run = useRef<Run>({ f }); const saved = useRef(false); const [, bump] = useState(0); const quiet = getState().profile.quiet;
  const put = (x: Partial<Run>) => { Object.assign(run.current, x); bump((n) => n + 1); }; const go = (n: number) => { stop(); if (n === 4) save(); setStep(n); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  useEffect(() => () => stop(), []);
  const save = () => { const r = run.current; if (r.hear == null && !r.typed && !r.echo && !r.follow && r.own == null) return; if (saved.current) return logLab(sc.id, r, true); saved.current = true; logLab(sc.id, r); scheduleAgain(sc.id, r.hear !== 0 && (r.own ?? 1) > 0, !!r.aid || r.hear !== 2 || r.own !== 2); };
  const P = { sc, F, pace, run: run.current, put, go };
  return <div className="stack l">
    <div className="row w sp"><Seg v={step} set={go} items={STEPS} /><Seg v={pace} set={setPace} items={[[0.75, 'Chậm'], [1, 'Vừa'], [1.15, 'Nhanh']]} /></div>
    {step === 0 ? <Hear {...P} /> : step === 1 ? <Dict {...P} /> : step === 2 ? <Shadow {...P} quiet={quiet} /> : step === 3 ? <Reply {...P} /> : <Recap {...P} again={again} />}
  </div>;
}
type P = { sc: LabScene; F: LabForm; pace: number; run: Run; put: (x: Partial<Run>) => void; go: (n: number) => void };
const Model = ({ F }: { F: LabForm }) => <div className="sunk"><Sent s={F.s} py size={2} /><p className="mute">{F.vi}</p></div>;
/** nút nghe chính, có nhớ đã nghe chưa */
function Hearing({ s, role = 'L', pace, label = 'Nghe cả câu', onHeard, main }: { s: string; role?: string; pace?: number; label?: string; onHeard?: () => void; main?: boolean }) {
  const [on, set] = useState(false); const live = useRef(true); useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  return <button className={`btn${main ? ' p' : ' s'}`} onClick={async () => { set(true); onHeard?.(); await playSent(s, role, pace); if (live.current) set(false); }}><SpeakerHigh size={main ? 24 : 18} weight={on ? 'fill' : 'bold'} />{on ? 'Đang phát...' : label}</button>;
}

function Hear({ sc, F, pace, run, put, go }: P) {
  const opts = useMemo(() => shuffle(sc.f.map((x) => x.o)), [F]); const opts2 = useMemo(() => shuffle(sc.f.map((x) => x.o)), [F]); const [heard, setHeard] = useState(false); const [out, setOut] = useState<string[]>([]); const [show, setShow] = useState(false); const [tip, setTip] = useState(false); const [other, setOther] = useState(0); const [o2, setO2] = useState(''); const done = out.at(-1) === F.o;
  const pick = (o: string) => { const ok = o === F.o; if (!out.length) { logAnswer('listen', ok, [], show || tip); } const n = [...out, o]; setOut(n); put({ hear: ok ? (n.length === 1 && !show && !tip ? 2 : 1) : 0, ...(show ? { aid: true } : {}) }); };
  return <section className="card stack"><div><p className="mute">Nghe lấy ý trước, chưa cần gõ gì.</p><h2>{sc.ask}</h2></div>
    <div className="row w"><Hearing main s={F.s} pace={pace} onHeard={() => setHeard(true)} /><button className="btn s" onClick={() => setTip(true)}><Lightbulb size={18} weight="bold" />Gợi ý nghe</button>{!show && <button className="btn s line" onClick={() => { setShow(true); setHeard(true); if (!done) put({ aid: true }); }}><Eye size={18} weight="bold" />Mở chữ</button>}</div>
    {tip && <p className="sunk">{sc.hint}</p>}
    <div className="opts">{opts.map((o) => <button key={o} className={`opt${out.includes(o) ? (o === F.o ? ' ok' : ' no') : ''}`} disabled={!heard || done || out.includes(o)} onClick={() => pick(o)}>{o}</button>)}</div>
    {!heard && <p className="mute">Nghe ít nhất một lần rồi chọn.</p>}
    {out.length > 0 && <p className={`b ${done ? 'jade' : 'red'}`} role="status">{done ? (out.length === 1 ? 'Đúng ngay lần đầu.' : 'Đúng rồi. Lần tới thử với câu khác.') : sc.hint}</p>}
    {(show || done) && <Model F={F} />}
    {done && (other === 0 ? <div className="sunk stack s"><p><b>Giọng khác có còn nghe ra?</b> Cùng câu, cùng tốc độ, người khác đọc.</p><div><button className="btn s" onClick={() => { setOther(1); playSent(F.s, 'M', pace); }}><UserSound size={18} weight="bold" />Nghe giọng nam</button></div></div>
      : <div className="sunk stack s"><div className="row w"><b>Người này nói gì?</b><Hearing s={F.s} role="M" pace={pace} label="Nghe lại" /></div><div className="row w">{opts2.map((o) => <button key={o} className={`btn s${o2 === o ? (o === F.o ? ' p' : ' line') : ''}`} disabled={!!o2} onClick={() => { setO2(o); put({ voice: o === F.o }); }}>{o}</button>)}</div>{o2 && <p className={`b ${o2 === F.o ? 'jade' : 'red'}`}>{o2 === F.o ? 'Đổi giọng vẫn hiểu.' : `Câu vẫn là "${F.o}". Lần sau bắt đầu bằng giọng nam.`}</p>}</div>)}
    <div className="row w"><button className={`btn${done ? ' p' : ''}`} onClick={() => go(1)}>Sang nghe chép<ArrowRight size={20} weight="bold" /></button><button className="btn line" onClick={() => go(2)}>Chưa biết gõ, nói theo luôn</button></div>
  </section>;
}

function Dict({ sc, F, pace, run, put, go }: P) {
  const [lv, setLv] = useState<1 | 2 | 3 | 4>(() => (Math.min(4, ((getState().lab[sc.id] || []).filter((r) => r.typed && !r.aid).at(-1)?.lv || 1) + 1) as 1 | 2 | 3 | 4)); const [txt, setTxt] = useState(''); const [res, setRes] = useState<DictRes | null>(null); const [n, setN] = useState(0); const [show, setShow] = useState(false); const [py, setPy] = useState<Map<string, { py: string }> | null>(null); const [why, setWhy] = useState(false); const [ho, setHo] = useState('');
  useEffect(() => { loadChars().then((x) => setPy(x.map)).catch(() => {}); }, []);
  const read = (c: string) => (py?.get(c)?.py || '').split(/[ ,/]/)[0]; const change = (x: number) => { setLv(x as 1); setTxt(''); setRes(null); setN(0); setShow(false); setWhy(false); setHo(''); };
  const opts = useMemo(() => shuffle([...new Set(sc.f.map((x) => hanOf(x.u[x.t])))]), [F]); const ok = res?.kind === 'ok'; const target = hanOf(F.u[F.t]); const homo = useMemo(() => (res?.kind === 'homo' ? shuffle([res.mine!, res.want!]) : []), [res]);
  const check = (v: string) => { const r = lv === 1 ? ({ kind: v === target ? 'ok' : 'char', at: 0, unit: v === target ? -1 : F.t, why: v === target ? 'Đúng cụm bạn nghe.' : 'Chưa phải cụm này. Nghe lại cả câu, chú ý chỗ trống.' } as DictRes) : gradeDict(F.u, v, lv === 2 ? F.t : null, read); setRes(r); setN(n + 1); setHo(''); if (!n) logAnswer('dict', r.kind === 'ok', [], show); if (r.kind === 'ok' || !run.typed) put({ lv, typed: r.kind === 'ok', ...(show || n >= 2 ? { aid: true } : {}) }); if (r.kind === 'ok') setWhy(false); };
  const lost = res?.lost ? decode(F.s).filter((k) => k.p.length && (k.t.includes(res.lost!) || res.lost!.includes(k.t))).map((k) => lookup(k.t, k.p)?.vi.split(/[;,(]/)[0]).filter(Boolean).join(', ') : '';
  return <section className="card stack"><div><h2>Nghe và chép lại</h2><p className="mute">Chọn mức hợp sức hôm nay. Đổi mức không bị tính là sai.</p></div>
    <Seg v={lv} set={change} items={LV.map((l, i) => [i + 1, l] as [number, string])} />
    <div className="row w"><Hearing main s={F.s} pace={pace} />{lv <= 2 && n > 0 && !ok && <Hearing s={F.u[F.t]} pace={pace} label="Nghe riêng chỗ trống" />}</div>
    {lv <= 2 ? <p className="gaps zh">{F.u.map((u, i) => (i === F.t && !ok ? <i key={i} aria-label="chỗ trống" /> : <span key={i}>{plain(u)}</span>))}</p> : <div className="units" aria-hidden="true">{F.u.map((u, i) => <i key={i} className={res && !ok && res.unit === i ? 'bad' : ok || (res && i < res.unit) ? 'ok' : ''} style={{ flexGrow: decode(u).reduce((a, k) => a + k.p.length, 0) }}>{i + 1}</i>)}</div>}
    {!ok && (lv === 1 ? <div className="opts">{opts.map((o) => <button key={o} className={`opt zh${txt === o ? ' no' : ''}`} style={{ fontSize: 26 }} onClick={() => { setTxt(o); check(o); }}>{o}</button>)}</div>
      : <form className="stack s" onSubmit={(e) => { e.preventDefault(); if (txt.trim()) check(txt); }}><input className="field" style={{ fontSize: 22 }} aria-label="Gõ điều bạn nghe được" autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} placeholder={lv === 4 ? 'Gõ chữ Hán của cả câu' : lv === 3 ? 'Gõ pinyin, ví dụ: ni3 hao3 hoặc nǐ hǎo' : 'Gõ pinyin hoặc chữ Hán của chỗ trống'} value={txt} onChange={(e) => { setTxt(e.target.value); setRes(null); setHo(''); }} /><div className="row w"><button className="btn p s" disabled={!txt.trim()}>Kiểm tra</button>{!show && <button type="button" className="btn s line" onClick={() => { setShow(true); put({ aid: true }); }}><Eye size={18} weight="bold" />Xem câu mẫu</button>}</div></form>)}
    {res && !ok && <div className="wrongfix stack s" role="status"><p><b className="red">{{ syl: 'Phần âm', tone: 'Dấu thanh', notone: 'Chưa ghi thanh', neutral: 'Thanh nhẹ', extra: 'Bị thừa', format: 'Cách gõ', homo: 'Chọn nhầm chữ', miss: 'Nghe sót', char: 'Mặt chữ', ok: '' }[res.kind]}.</b> {res.why}</p>
      {lost && <p>Thông tin bị mất: <b>{lost}</b>.</p>}
      {res.kind === 'homo' && <div className="stack s"><p>Câu này nghĩa là "{F.vi}" Chữ nào hợp nghĩa?</p><div className="row">{homo.map((c) => <button key={c} className={`btn s zh${ho === c ? (c === res.want ? ' p' : ' line') : ''}`} style={{ fontSize: 26 }} onClick={() => setHo(c)}>{c}</button>)}</div>{ho && <p>{ho === res.want ? 'Đúng. Giờ sửa lại trong câu.' : `${ho}: ${lookup(ho)?.vi || 'nghĩa khác'}. Thử chữ kia.`}</p>}</div>}
      <div className="row w">{lv > 1 && <Hearing s={F.s} pace={pace} label="Nghe lại cả câu" />}{lv > 2 && n > 1 && res.unit >= 0 && <Hearing s={F.u[res.unit]} pace={pace} label={`Nghe riêng cụm ${res.unit + 1}`} />}{!why && <button className="btn s" onClick={() => setWhy(true)}>Vì sao tôi sai?</button>}</div></div>}
    {why && res && !ok && <Cause sc={sc} F={F} unit={res.unit < 0 ? F.t : res.unit} pace={pace} mine={res.mine} put={put} go={go} />}
    {ok && <div className="stack s" role="status"><p className="b jade">{res!.why}</p><Model F={F} /><p>{sc.tip}</p>{lv < 4 && <div><button className="btn s" onClick={() => change(lv + 1)}>Thử mức khó hơn: {LV[lv].toLowerCase()}</button></div>}</div>}
    {show && !ok && <Model F={F} />}
    <div><button className={`btn${ok ? ' p' : ''}`} onClick={() => go(2)}>Sang nói đuổi<ArrowRight size={20} weight="bold" /></button></div>
  </section>;
}
export const CAUSE: Record<string, [string, string, string, number]> = { nghe: ['Chưa nghe ra âm', 'Nghe lại ở tốc độ chậm, rồi nói theo từng cụm.', 'Nói theo từng cụm', 2], chuoi: ['Nhớ không hết câu', 'Nghe ra từng cụm nhưng quên khi ghép. Tập ghép câu từ cuối lên.', 'Ghép câu từ cuối', 2], chu: ['Nhầm mặt chữ', 'Tai bạn nghe đúng. Chọn mức "Chọn cụm" rồi "Gõ chữ Hán" với câu này.', '', 1], nghia: ['Chưa hiểu nghĩa', 'Quay lại nghe lấy ý, chưa vội chép.', 'Nghe lấy ý', 0] };
/** ba câu hỏi ngắn để tìm nguyên nhân; người học sửa được kết luận */
function Cause({ sc, F, unit, pace, mine, put, go }: { sc: LabScene; F: LabForm; unit: number; pace: number; mine?: string; put: P['put']; go: P['go'] }) {
  const u = F.u[unit]; const [q, setQ] = useState(0); const [c, setC] = useState('');
  const sets = useMemo(() => { const p = decode(u).flatMap((k) => k.p), i = Math.max(0, p.findIndex((x) => toneOf(x) < 5)), t = toneOf(p[i]); const alt = [1, 2, 3, 4].filter((x) => x !== t && !(t === 3 && x === 2)).slice(0, 2).map((x) => p.map((s, k) => (k === i ? s.slice(0, -1) + x : s)).map(mark).join(' ')); const hz = hanOf(u); const other = [...new Set([mine && mine.length === hz.length ? mine : '', ...sc.f.flatMap((x) => x.u.map(hanOf)).sort((a, b) => Math.abs(a.length - hz.length) - Math.abs(b.length - hz.length))].filter((x) => x && x !== hz))].slice(0, 2);
    return [{ q: 'Nghe riêng cụm này. Bạn nghe được âm nào?', a: p.map(mark).join(' '), o: shuffle([p.map(mark).join(' '), ...alt]) }, { q: `Chữ nào đọc là "${pyOf(u)}"?`, a: hz, o: shuffle([hz, ...other]) }, { q: sc.ask, a: F.o, o: shuffle(sc.f.map((x) => x.o)) }]; }, [u]);
  useEffect(() => { playSent(u, 'L', pace); }, []);
  const end = (k: string) => { setC(k); put({ cause: k }); };
  if (c) return <div className="sunk stack s"><p className="b">Có vẻ bạn vướng ở: {CAUSE[c][0].toLowerCase()}</p><p>{CAUSE[c][1]}</p>{CAUSE[c][2] && <div><button className="btn s p" onClick={() => go(CAUSE[c][3])}>{CAUSE[c][2]}</button></div>}<p className="mute">Không đúng? Chọn lại:</p><Seg v={c} set={end} items={Object.entries(CAUSE).map(([k, x]) => [k, x[0]] as [string, string])} /></div>;
  const S = sets[q]; return <div className="sunk stack s"><p className="mute small">Câu {q + 1}/3, không tính điểm</p><div className="row w"><b>{S.q}</b>{q === 0 && <Hearing s={u} pace={pace} label="Nghe cụm" />}</div><div className="row w">{S.o.map((o) => <button key={o} className={`btn s${q === 1 ? ' zh' : ''}`} style={q === 1 ? { fontSize: 24 } : undefined} onClick={() => (o !== S.a ? end(['nghe', 'chu', 'nghia'][q]) : q < 2 ? setQ(q + 1) : end('chuoi'))}>{o}</button>)}</div>{q === 0 && <button className="pri b" style={{ justifySelf: 'start', minHeight: 40 }} onClick={() => setQ(1)}>Không có loa, bỏ qua câu này</button>}</div>;
}

type Mode = 'echo' | 'follow' | 'build';
const FOCUS = ['Lượt này chỉ cần bám nhịp, sai âm cũng cứ nói tiếp.', 'Lượt này để ý thanh của cụm khó.', 'Lượt này cất mẫu, tự nói lại cả câu rồi thu để so.'];
function Shadow({ sc, F, pace, run, put, go, quiet }: P & { quiet: boolean }) { return <section className="card stack"><div><h2>Nhắc lại rồi nói đuổi</h2><p className="mute">Nhắc từng cụm cho quen miệng, sau đó nói cùng lúc với mẫu.</p></div><ShadowBox u={F.u} s={F.s} url={(k) => sentUrl(k, 'L')} pace={pace} tip={sc.tip} first={run.cause === 'chuoi' ? 'build' : 'echo'} quiet={quiet} onRound={(m, cap) => put({ [m === 'follow' ? 'follow' : 'echo']: (run[m === 'follow' ? 'follow' : 'echo'] || 0) + 1, cap })} /><div><button className="btn p" onClick={() => go(3)}>Sang tự đáp<ArrowRight size={20} weight="bold" /></button></div></section>; }
/** ô nói đuổi dùng chung cho tình huống có sẵn và bài tự tạo. url trả về tệp đọc của một đoạn, không có thì dùng giọng trình duyệt */
export function ShadowBox({ u, s, url, pace, tip, first = 'echo', quiet, onRound, whole }: { u: string[]; s: string; url: (x: string) => string; pace: number; tip?: string; first?: Mode; quiet?: boolean; onRound?: (m: Mode, cap: 'both' | 'han' | 'none') => void; whole?: boolean }) {
  const [m, setM] = useState<Mode>(whole ? 'follow' : first); const [cap, setCap] = useState<'both' | 'han' | 'none'>('both'); const [open, setOpen] = useState<number[]>([]); const [now, setNow] = useState<{ from: number; to: number; you: boolean } | null>(null); const [n, setN] = useState(0); const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; stop(); }; }, []);
  const halt = () => { stop(); setNow(null); }; const last = u.length - 1;
  const start = async () => { const items = m === 'echo' ? [...u.map((x, i) => ({ x, a: i, b: i, wait: true })), { x: s, a: 0, b: last, wait: false }] : m === 'follow' ? [{ x: s, a: 0, b: last, wait: false }] : u.map((_, k) => ({ x: u.slice(last - k).join(' '), a: last - k, b: last, wait: true }));
    const ok = await playTurns(items.map((i) => ({ urls: url(i.x), zh: plain(i.x), wait: i.wait })), (i, you) => live.current && setNow({ from: items[i].a, to: items[i].b, you }), pace); if (!live.current) return; if (ok) { setNow(null); setN((k) => k + 1); onRound?.(m, cap); } };
  const down = cap === 'both' ? 'han' : 'none';
  return <div className="stack">
    {!whole && <Seg v={m} set={(x) => { halt(); setM(x); }} items={[['echo', 'Nhắc từng cụm'], ['follow', 'Nói đuổi cả câu'], ['build', 'Ghép từ cuối']]} />}
    <p>{m === 'echo' ? 'Nghe hết một cụm, máy dừng lại thì bạn nhắc.' : m === 'follow' ? 'Mẫu chạy liền cả câu. Bạn nói theo sau một nhịp, đừng đợi mẫu dừng.' : 'Bắt đầu từ cụm cuối, ghép dần lên đầu câu. Nói được cả câu rồi thì bỏ qua cách này.'}</p>
    <div className="chunks">{u.map((x, i) => { const on = !!now && i >= now.from && i <= now.to; const hid = cap === 'none' && !open.includes(i); return <button key={i} className={`chunk${on ? (now!.you ? ' you' : ' on') : ''}`} aria-label={hid ? `Cụm ${i + 1}, chạm để mở chữ` : `Nghe cụm ${hanOf(x)}`} onClick={() => { if (hid) return setOpen([...open, i]); setNow(null); playTurns([{ urls: url(x), zh: plain(x), wait: false }], () => {}, pace); }}>{cap === 'both' && <span className="mute">{pyOf(x)}</span>}<span className="zh">{hid ? '…' : hanOf(x)}</span></button>; })}</div>
    <div className="row w"><button className="btn p" onClick={now ? halt : start}>{now ? <Stop size={20} weight="fill" /> : <Play size={20} weight="fill" />}{now ? 'Dừng' : n ? 'Thêm một lượt' : 'Bắt đầu'}</button><Seg v={cap} set={(x) => { setCap(x); setOpen([]); }} items={Object.entries(CAP) as ['both', string][]} /></div>
    <p className="b" role="status" aria-live="polite" style={{ minHeight: 26 }}>{now ? (now.you ? 'Đến lượt bạn nói' : m === 'follow' ? 'Nói theo ngay' : 'Nghe') : n ? `Xong ${n} lượt. ${FOCUS[n % 3]}` : FOCUS[0]}</p>
    {n > 0 && !now && cap !== 'none' && <div><button className="btn s" onClick={() => { setCap(down); setOpen([]); }}>Ẩn bớt: {CAP[down].toLowerCase()}</button></div>}
    {tip && cap === 'both' && <p className="sunk">{tip}</p>}
    {!quiet && <div className="stack s"><h3>{m === 'follow' ? 'Thu lúc nói đuổi (đeo tai nghe)' : 'Thu để so với mẫu'}</h3><Speaker key={m} syls={sylsOf(s)} chars={charOf(s)} refUrl={url(s)} along={m === 'follow'} sizes={u.map((x) => decode(x).reduce((a, k) => a + k.p.length, 0))} /></div>}
  </div>;
}

/** đổi một chi tiết, rồi tắt tiếng một vai để tự đáp */
function Reply({ sc, pace, put, run, go }: P) {
  const [a, setA] = useState<0 | 1 | 2 | null>(run.swap ?? null), [b, setB] = useState<0 | 1 | 2 | null>(run.own ?? null); const grade = (r: { ok: boolean; hint: boolean }, aid = false): 0 | 1 | 2 => (!r.ok ? 0 : r.hint || aid ? 1 : 2);
  const [beat, setBeat] = useState<'free' | 'real'>('free'); const [text, setText] = useState(false); const aid = useRef(false); const [turn, setTurn] = useState(''); const T = useRef(0); useEffect(() => () => clearTimeout(T.current), []);
  const cue = async () => { clearTimeout(T.current); setTurn('Người kia đang nói'); await playSent(sc.cue[0], 'M', pace); if (beat === 'free') return setTurn('Đến lượt bạn, cứ nghĩ thoải mái'); const ms = 1600 + sylsOf(sc.role.zh).length * 420; setTurn(`Đến lượt bạn: ${Math.round(ms / 1000)} giây`); T.current = window.setTimeout(() => setTurn('Hết lượt. Nói chưa kịp thì nghe lại và thử lần nữa.'), ms); };
  const both = async () => { aid.current = true; clearTimeout(T.current); setTurn('Nghe cả hai vai'); await playTurns([{ urls: sentUrl(sc.cue[0], 'M'), zh: plain(sc.cue[0]), wait: false }, { urls: sentUrl(sc.role.zh, 'L'), zh: plain(sc.role.zh), wait: false }], () => {}, pace); setTurn('Giờ vai của bạn đã tắt tiếng. Nghe câu hỏi rồi tự đáp.'); };
  const base = sc.f[0];
  return <div className="stack l"><section className="card stack"><div><h2>Đổi một chi tiết</h2><p className="mute">Nghe câu gốc, rồi nói lại với đúng một chỗ khác đi.</p></div><div className="row w"><Hearing main s={base.s} pace={pace} label="Nghe câu gốc" /></div><FreeAnswer q={sc.swap.q} zh={sc.swap.zh} vi={sc.swap.vi} need={sc.swap.need} hint={`Giữ nguyên khung câu gốc (${base.vi.replace(/[.!?]$/, '')}), chỉ thay một cụm.`} role="L" onDone={(r) => { const g = grade(r); setA(g); put({ swap: g }); logAnswer('free', r.ok, [], r.hint); }} /></section>
    <section className="card stack"><div><h2>Tắt tiếng vai của bạn</h2><p className="mute">Chỉ nghe thấy người kia. Lời của bạn là do bạn tự nghĩ.</p></div>
      <Seg v={beat} set={setBeat} items={[['free', 'Nghĩ thoải mái'], ['real', 'Theo nhịp thật']]} />
      <div className="row w"><button className="btn p" onClick={cue}><SpeakerHigh size={22} weight="bold" />Nghe người kia nói</button>{b == null && <button className="btn s line" onClick={both}>Nghe mẫu cả hai vai</button>}<button className="btn s line" onClick={() => setText(!text)}>{text ? 'Cất chữ' : 'Xem người kia nói gì'}</button></div>
      <p className="b" role="status" aria-live="polite" style={{ minHeight: 26 }}>{turn}</p>
      {text && <div className="sunk"><Sent s={sc.cue[0]} py /><p className="mute">{sc.cue[1]}</p></div>}
      <FreeAnswer q={sc.role.q} zh={sc.role.zh} vi={sc.role.vi} need={sc.role.need} hint={`Ý cần nói: ${sc.role.vi}`} ck={sc.role.ck} role="L" onDone={(r) => { clearTimeout(T.current); const g = grade(r, aid.current); setB(g); put({ own: g }); logAnswer('free', r.ok, [], g === 1); }} /></section>
    <div><button className={`btn${a != null && b != null ? ' p' : ''}`} onClick={() => go(4)}>Xem tổng kết<ArrowRight size={20} weight="bold" /></button></div></div>;
}

export const say = { hear: ['Chưa nghe ra ý', 'Đúng khi thử lại hoặc có gợi ý', 'Đúng ngay lần đầu'], own: ['Chưa đáp được', 'Đáp được khi có gợi ý', 'Tự đáp đủ ý'] };
function advice(r: Run): [string, number] {
  if (r.hear == null) return ['Lần tới nghe lấy ý trước khi mở chữ.', 0]; if (r.hear < 2) return ['Lần tới nghe câu còn lại của bài này, chưa mở chữ vội.', 0];
  if (r.cause) return [CAUSE[r.cause][1], CAUSE[r.cause][3]]; if (!r.typed) return ['Lần tới thử chép một cụm ngắn. Chưa cần gõ cả câu.', 1];
  if (r.own == null) return ['Lần tới bắt đầu từ bước Tự đáp: tắt vai của mình rồi trả lời.', 3]; if (r.own < 2) return ['Nghe câu hỏi và đáp một lần trước khi mở bất kỳ gợi ý nào.', 3];
  if (!r.follow) return ['Bạn tự đáp được rồi. Lần tới thử nói đuổi cả câu khi ẩn chữ.', 2]; return ['Vài ngày nữa web sẽ hỏi lại bằng một câu bạn chưa từng nghe.', 4];
}
function Recap({ sc, run, go, again }: P & { again: () => void }) {
  const [t, to] = advice(run); const due = useStore((s) => s.again.find((x) => x.id === sc.id)?.due); const row = (a: string, b: string) => <div className="row sp"><span className="mute">{a}</span><b>{b}</b></div>; const empty = run.hear == null && !run.typed && !run.echo && !run.follow && run.own == null;
  return <section className="card stack"><h2>{empty ? 'Chưa làm bước nào' : 'Lượt này của bạn'}</h2><p className="sunk"><b>Lần tới:</b> {t}</p>
    {!empty && <div className="stack s">{row('Nghe ý', run.hear == null ? 'Chưa thử' : say.hear[run.hear])}{row('Nghe giọng khác', run.voice == null ? 'Chưa thử' : run.voice ? 'Vẫn hiểu' : 'Chưa quen')}{row('Nghe chép', run.lv ? `${LV[run.lv - 1]}: ${run.typed ? (run.aid ? 'đúng, có hỗ trợ' : 'đúng') : 'chưa đúng'}` : 'Chưa thử')}{row('Nhắc từng cụm, nói đuổi', `${run.echo || 0} lượt, ${run.follow || 0} lượt${run.cap ? `, ${CAP[run.cap].toLowerCase()}` : ''}`)}{row('Đổi một chi tiết', run.swap == null ? 'Chưa thử' : say.own[run.swap])}{row('Tự đáp', run.own == null ? 'Chưa thử' : say.own[run.own])}</div>}
    {due && !empty && <p className="mute">Đã lưu. Web sẽ kiểm tra lại từ ngày {due.split('-').reverse().slice(0, 2).join('/')}.</p>}
    <div className="row w">{to < 4 && <button className="btn p" onClick={() => go(to)}>Làm luôn phần đó</button>}<button className={`btn${to === 4 ? ' p' : ''}`} onClick={again}><Shuffle size={20} weight="bold" />Luyện câu còn lại</button><a className="btn line" href="#/nghe-noi">Về danh sách</a></div></section>;
}

/** Kiểm tra lại sau vài ngày, ưu tiên câu chưa từng gặp */
export function LabCheck({ sc }: { sc: LabScene }) {
  const runs = getState().lab[sc.id] || []; const [f] = useState(() => { const seen = runs.map((r) => r.f); return [2, 1, 0].find((i) => !seen.includes(i)) ?? [0, 1, 2].sort((a, b) => seen.lastIndexOf(a) - seen.lastIndexOf(b))[0]; }); const fresh = useRef(!runs.some((r) => r.f === f)).current;
  const F = sc.f[f]; const opts = useMemo(() => shuffle(sc.f.map((x) => x.o)), [sc]); const [heard, setHeard] = useState(false); const [o, setO] = useState(''); const [end, setEnd] = useState(false); const ok = o === F.o;
  return <div className="stack l"><header><h1>{sc.t}</h1><p className="mute">{fresh ? 'Câu này bạn chưa từng nghe. Làm được nghĩa là hiểu thật, không phải nhớ câu cũ.' : 'Câu này bạn đã gặp. Xem còn nhớ không.'}</p></header>
    <section className="card stack"><h2>{sc.ask}</h2><div><Hearing main s={F.s} onHeard={() => setHeard(true)} /></div><div className="opts">{opts.map((x) => <button key={x} className={`opt${o ? (x === F.o ? ' ok' : x === o ? ' no' : '') : ''}`} disabled={!heard || !!o} onClick={() => { setO(x); logAnswer('listen', x === F.o); }}>{x}</button>)}</div>{o && <><p className={`b ${ok ? 'jade' : 'red'}`} role="status">{ok ? 'Đúng.' : `Chưa đúng. ${sc.hint}`}</p><Model F={F} /></>}</section>
    {o && <section className="card stack"><div><button className="btn p" onClick={() => playSent(sc.cue[0], 'M')}><SpeakerHigh size={22} weight="bold" />Nghe người kia nói</button></div><FreeAnswer q={sc.role.q} zh={sc.role.zh} vi={sc.role.vi} need={sc.role.need} hint={`Ý cần nói: ${sc.role.vi}`} ck={sc.role.ck} role="L" onDone={(r) => { if (end) return; setEnd(true); const own = !r.ok ? 0 : r.hint ? 1 : 2; logAnswer('free', r.ok, [], r.hint); logLab(sc.id, { f, hear: ok ? 2 : 0, own, test: true }); scheduleAgain(sc.id, ok && r.ok, r.hint); }} /></section>}</div>;
}
