import { useEffect, useMemo, useRef, useState } from 'react';
import { CaretRight, MagnifyingGlass, Star } from '@phosphor-icons/react';
import { BASE, LESSONS, LV_NAME, PACKS, WORD, WORDS, loadDict, pic, posVi, type DictRow } from '../lib/data';
import { fold, isHan, mark, surface } from '../lib/text';
import { playWord, wordUrl } from '../lib/audio';
import { LEVEL_VI, addCard, dueForecast, TRACK_VI, levelOf, nextDue, recall, wordIds, wordLevel, type Level, type Track } from '../lib/srs';
import { update, useStore } from '../lib/store';
import { Bar, Py, SaySent, Sent, Seg, Speak, Stroke, ToneCurve } from '../ui/kit';
import { Speaker } from '../ui/Speaker';
import { WriteQuiz } from '../ui/ExView';
import { CharNote, useChar } from './Runner';
import { charsFor } from '../lib/han';
import { MeasureOf } from '../ui/Measure';
import { go } from '../App';

type Row = { id: string; zh: string; p: string; vi: string; hv: string; lv: number; tr: string; pos: string };
const core = (): Row[] => WORDS.map((w) => ({ id: w.id, zh: w.zh, p: w.p, vi: w.vi, hv: w.hv || '', lv: w.lv, tr: w.tr || '', pos: w.pos }));
const LVS = [1, 2, 3, 4, 5, 6, 7]; const TOPICS = () => [...LESSONS.map((l) => ({ id: l.id, t: `HSK ${l.lv}, bài ${l.no}: ${l.title}` })), ...PACKS.map((p) => ({ id: p.id, t: `HSK 3: ${p.title}` }))];
let memo = { lv: 1, q: '', f: 'all', topic: '' };
export function Vocab() {
  const [lv, setLv] = useState(memo.lv), [q, setQ] = useState(memo.q), [f, setF] = useState(memo.f), [topic, setTopic] = useState(memo.topic); const [n, setN] = useState(60); const [dict, setDict] = useState<Record<number, DictRow[]>>({}); const [err, setErr] = useState(''); const cards = useStore((s) => s.cards), star = useStore((s) => s.star), S = useStore((s) => s); const more = useRef<HTMLDivElement>(null);
  memo = { lv, q, f, topic }; const need = q.trim() ? [4, 5, 6, 7] : lv > 3 ? [lv] : [];
  useEffect(() => { need.filter((l) => !dict[l]).forEach((l) => loadDict(l).then((d) => setDict((x) => ({ ...x, [l]: d }))).catch(() => setErr('Không tải được dữ liệu cấp cao. Kiểm tra mạng rồi tải lại trang.'))); }, [lv, !!q.trim()]);
  useEffect(() => { setN(60); }, [lv, q, f, topic]);
  useEffect(() => { if (!more.current) return; const o = new IntersectionObserver((e) => { if (e[0].isIntersecting) setN((x) => x + 80); }, { rootMargin: '600px' }); o.observe(more.current); return () => o.disconnect(); });
  const C = useMemo(core, []); const Q = q.trim();
  const rows = useMemo(() => {
    let r: Row[]; if (Q) { const all: Row[] = [...C, ...[4, 5, 6, 7].flatMap((l) => dict[l] || [])]; const k = fold(Q), ks = k.replace(/[\s']/g, ''); const score = (w: Row) => { if (/[\u3400-\u9fff]/.test(Q)) return w.zh === Q ? 0 : w.zh.startsWith(Q) ? 1 : w.zh.includes(Q) || w.tr.includes(Q) ? 2 : 99; const py = fold(w.p.replace(/[\d.]/g, '')), pn = w.p.replace(/\./g, '').toLowerCase(), v = fold(w.vi); if (py === ks || pn === ks) return 0; const vs = v.split(/[;,]/).map((x) => x.trim()); if (vs.includes(k)) return w.vi.toLowerCase().includes(Q.toLowerCase()) ? 0.5 : 1; if (fold(w.hv) === k) return 1.5; if (new RegExp(`(^|[^a-z])${k.replace(/[^a-z0-9 ]/g, '')}([^a-z]|$)`).test(v)) return w.vi.toLowerCase().includes(Q.toLowerCase()) ? 2 : 4; if (py.startsWith(ks)) return 3; return 99; };
      r = all.map((w) => [score(w) + w.lv * 0.01, w] as const).filter((x) => x[0] < 90).sort((a, b) => a[0] - b[0]).map((x) => x[1]); }
    else r = lv <= 3 ? C.filter((w) => w.lv === lv) : dict[lv] || [];
    if (topic && !Q && lv <= 3) { const ids = new Set(LESSONS.find((l) => l.id === topic)?.words || PACKS.find((p) => p.id === topic)?.words); r = C.filter((w) => ids.has(w.id)); }
    if (f === 'star') r = (Q ? r : [...C, ...Object.values(dict).flat()]).filter((w) => star.includes(w.id)); else if (f !== 'all') r = r.filter((w) => wordLevel({ cards }, w.id) === f); return r;
  }, [Q, lv, f, topic, dict, cards, star]);
  const mine = wordIds(S), cnt = (l: Level) => mine.filter((k) => wordLevel(S, k) === l).length; const fc = useMemo(() => dueForecast(S, 7), [cards]);
  return <div className="stack l"><div className="stack s"><h1>Kho từ vựng</h1><p className="mute" style={{ maxWidth: '64ch' }}>11.000 từ của HSK 3.0, từ cấp 1 đến 9. Bấm vào từ để xem cách đọc, nghĩa, cấu tạo chữ và tập viết từng nét.</p></div>
    {mine.length > 0 && <section className="card stack"><div className="facts">{(['learning', 'known', 'solid'] as Level[]).map((l) => <div key={l} className="fact"><b>{cnt(l)}</b>{LEVEL_VI[l].toLowerCase()}</div>)}<div className="fact"><b>{star.length}</b>đã đánh dấu</div></div><p className="mute">Cần ôn hôm nay {fc[0]} từ, ngày mai {fc[1]} từ.</p><div className="row w"><a className="btn p s" href="#/hoc/on">Ôn từ đến hạn</a>{star.length > 0 && <a className="btn s" href="#/hoc/sao">Ôn từ đã đánh dấu</a>}</div></section>}
    <div className="stack"><label style={{ position: 'relative', display: 'block' }}><MagnifyingGlass size={22} weight="bold" className="mute" style={{ position: 'absolute', left: 17, top: 17 }} /><input className="field" style={{ paddingLeft: 50, minHeight: 56, fontSize: 19 }} type="search" placeholder="Tìm: 学生, xuesheng, học sinh" aria-label="Tìm từ" value={q} onChange={(e) => setQ(e.target.value)} /></label>
      {!Q && <Seg v={lv} set={(l) => { setLv(l); setTopic(''); }} items={LVS.map((l) => [l, LV_NAME(l)])} />}
      <div className="row w"><select className="field" style={{ width: 'auto', minHeight: 46 }} aria-label="Lọc theo mức nhớ" value={f} onChange={(e) => setF(e.target.value)}><option value="all">Tất cả</option><option value="new">Chưa học</option><option value="learning">Đang học</option><option value="known">Đã nhớ</option><option value="solid">Nhớ chắc</option><option value="star">Đã đánh dấu</option></select>{lv <= 3 && !Q && <select className="field" style={{ width: 'auto', maxWidth: '100%', minHeight: 46 }} aria-label="Lọc theo bài" value={topic} onChange={(e) => setTopic(e.target.value)}><option value="">Mọi bài</option>{TOPICS().filter((t) => t.id[1] === String(lv)).map((t) => <option key={t.id} value={t.id}>{t.t}</option>)}</select>}<span className="mute">{rows.length.toLocaleString('vi')} từ</span></div></div>
    {err && <p className="wrongfix">{err}</p>}
    {rows.length ? <div className="list">{rows.slice(0, n).map((w) => <a key={w.id + w.lv} className="li h" href={`#/tu/${encodeURIComponent(w.id)}`}><span className="zh" lang="zh-CN">{w.zh}</span><span style={{ minWidth: 0 }}><Py p={w.p.split('.')} cls="b" />{Q && <span className="mute small"> {LV_NAME(w.lv)}</span>}<br /><span className="mute">{w.vi}</span></span><span className="row" style={{ gap: 0 }} onClick={(e) => e.preventDefault()}>{cards[w.id] && <span className={`tag ${wordLevel({ cards }, w.id) === 'learning' ? 'a' : ''} hide-s`}>{LEVEL_VI[wordLevel({ cards }, w.id)]}</span>}<Speak onPlay={() => playWord(w.zh, w.p.split('.'), w.lv)} /></span></a>)}</div>
      : <p className="card mute c">{need.some((l) => !dict[l]) && !err ? 'Đang tải...' : f === 'star' ? 'Chưa có từ nào được đánh dấu. Mở một từ rồi bấm ngôi sao.' : 'Không có từ nào khớp.'}</p>}
    {n < rows.length && <div ref={more} style={{ height: 1 }} />}
  </div>;
}
export function WordPage({ id }: { id: string }) {
  const w = WORD.get(id); const [d, setD] = useState<Row | null | undefined>(w ? { ...w, hv: w.hv || '', tr: w.tr || '' } : undefined); const cards = useStore((s) => s.cards), star = useStore((s) => s.star.includes(id)); const [say, setSay] = useState(false); const [ci, setCi] = useState(0); const [mode, setMode] = useState<'see' | 'guide' | 'free'>('see'); const [msg, setMsg] = useState('');
  useEffect(() => { setSay(false); setCi(0); setMode('see'); setMsg(''); if (WORD.get(id)) { const x = WORD.get(id)!; setD({ ...x, hv: x.hv || '', tr: x.tr || '' }); return; } setD(undefined); let on = true; (async () => { for (const l of [4, 5, 6, 7]) { const r = (await loadDict(l).catch(() => [] as DictRow[])).find((x) => x.id === id); if (r) { if (on) setD(r); return; } } if (on) setD(null); })(); return () => { on = false; }; }, [id]);
  if (d === undefined) return <p className="mute">Đang tải...</p>; if (d === null) return <p>Không tìm thấy từ này. <a className="jade b" href="#/tu-vung">Về kho từ</a></p>;
  const p = d.p.split('.'), cs = [...new Set([...d.zh].filter(isHan))], c = cs[ci] || cs[0], card = cards[id]; const L = w ? LESSONS.find((l) => l.id === w.l) || PACKS.find((x) => x.id === w.l) : undefined;
  const same = WORDS.filter((x) => x.id !== id && cs.some((k) => x.zh.includes(k))).slice(0, 10);
  return <div className="stack l"><p><button className="jade b" style={{ minHeight: 44 }} onClick={() => (history.length > 1 ? history.back() : go('tu-vung'))}>Quay lại</button></p>
    <section className="card stack"><div className="row top"><div className="grow"><h1 className="zh" style={{ fontSize: 'clamp(60px,16vw,104px)', fontWeight: 400, lineHeight: 1.08 }} lang="zh-CN">{d.zh}</h1><Py p={p} /><p style={{ fontSize: 26, fontWeight: 700, marginTop: 8 }}>{d.vi}</p></div>{pic(id) && <img src={pic(id)!} alt="" style={{ width: 'clamp(72px,20vw,130px)' }} />}</div>
      <div className="row w"><span className="tag">{LV_NAME(d.lv)}</span>{d.hv && <span className="tag n">Hán Việt: {d.hv}</span>}{posVi(d.pos) && <span className="tag n">{posVi(d.pos)}</span>}{d.tr && d.tr !== d.zh && <span className="tag n">Phồn thể: <span className="zh" style={{ fontSize: 19 }}>{d.tr}</span></span>}</div>
      <div className="row w"><Speak fill onPlay={() => playWord(d.zh, p, d.lv)} /><Speak slow onPlay={() => playWord(d.zh, p, d.lv, 0.65)} />{p.length <= 4 && p.map((x, i) => <ToneCurve key={i} t={+x.slice(-1)} w={46} />)}<button className={`btn s${say ? '' : ' p'}`} onClick={() => setSay(!say)}>{say ? 'Đóng phần nói' : 'Đọc và chấm điểm'}</button><button className="btn s" aria-pressed={star} onClick={() => update((s) => { s.star = star ? s.star.filter((x) => x !== id) : [...s.star, id]; })}><Star size={20} weight={star ? 'fill' : 'bold'} style={{ color: star ? 'var(--amber)' : undefined }} />{star ? 'Đã đánh dấu' : 'Đánh dấu'}</button></div>
      {say && <Speaker syls={surface([{ t: d.zh, p }]).flat().map((x) => x.toLowerCase())} chars={charsFor(d.zh, p.length)} refUrl={d.lv <= 3 ? wordUrl(d.zh, p) : undefined} />}</section>
    {w && <section className="card stack s"><h2>Dùng trong câu</h2><div className="row"><div className="grow"><Sent s={w.ex} size={2} hl={w.zh} /><p style={{ marginTop: 6 }}>{w.ev}</p></div><SaySent s={w.ex} /></div>{w.tip && <p className="sunk"><b className="jade">Mẹo nhớ:</b> {w.tip}</p>}<MeasureOf zh={d.zh} />{L && <a className="jade b row" style={{ minHeight: 44 }} href={`#/bai/${L.id}`}>Học trong bài: {L.title}<CaretRight size={18} weight="bold" /></a>}</section>}
    <section className="card stack"><div className="row sp w"><h2>Cách viết tay</h2>{cs.length > 1 && <Seg v={ci} set={(x) => { setCi(x); setMode('see'); setMsg(''); }} items={cs.map((k, i) => [i, k])} />}</div>
      <CharNote c={c} /><div className="grid2" style={{ alignItems: 'start' }}><div className="stack s" style={{ justifyItems: 'center' }}>{mode === 'see' ? <><Stroke key={c} c={c} size={280} auto onClick /><p className="mute">Bấm vào chữ để xem lại nét chạy</p></> : <WriteQuiz key={c + mode} c={c} guided={mode === 'guide'} onDone={(m) => setMsg(m === 0 ? 'Đúng hết các nét!' : `Xong, sai ${m} lần.`)} />}{msg && <p className="b jade" role="status">{msg}</p>}<Seg v={mode} set={(m) => { setMode(m); setMsg(''); }} items={[['see', 'Xem mẫu'], ['guide', 'Viết theo'], ['free', 'Tự viết']]} /></div><StrokeSteps c={c} /></div></section>
    <section className="card stack s"><h2>Mức độ ghi nhớ</h2>{card ? <>{(['', '#n', '#v'] as Track[]).map((t) => { const k = cards[id + t]; return <div key={t} className="stack s" style={{ gap: 4 }}><div className="row sp"><b>{TRACK_VI[t]}</b><span className="mute">{k ? `${LEVEL_VI[levelOf(k)].toLowerCase()}, ôn lại ${nextDue(k)}` : 'chưa luyện'}</span></div><Bar v={k ? recall(k) : 0} /></div>; })}<p className="mute">Thanh càng đầy thì khả năng bạn còn nhớ lúc này càng cao.</p></> : w ? <><p className="mute">Từ này chưa có trong lịch ôn.</p><div><button className="btn s p" onClick={() => addCard(id)}>Thêm vào lịch ôn</button></div></> : <p className="mute">Lịch ôn tự động hiện có cho từ HSK 1–3. Bạn có thể đánh dấu từ này để xem lại.</p>}</section>
    {same.length > 0 && <section className="stack s"><h2>Từ có chung chữ</h2><div className="chipz">{same.map((x) => <a key={x.id} className="chip" href={`#/tu/${encodeURIComponent(x.id)}`}><Py p={x.p.split('.')} cls="py" /><span className="zh">{x.zh}</span><span className="small mute">{x.vi.split(/[;,(]/)[0]}</span></a>)}</div></section>}
  </div>;
}
/** Từng bước viết: mỗi ô thêm một nét */
function StrokeSteps({ c }: { c: string }) {
  const [st, set] = useState<string[] | null>(null); const inf = useChar(c); useEffect(() => { let on = true; set(null); fetch(`${BASE}strokes/${c.codePointAt(0)!.toString(16)}.json`).then((r) => r.json()).then((j) => on && set(j.strokes)).catch(() => on && set([])); return () => { on = false; }; }, [c]);
  if (!st) return null; if (!st.length) return <p className="mute">Chưa có dữ liệu nét cho chữ này.</p>;
  return <div className="stack s"><p><b>{st.length} nét</b>{inf?.i?.py ? `, đọc là ${inf.i.py}` : ''}. Nét đỏ là nét viết ở bước đó.</p><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(66px, 1fr))', gap: 8 }}>{st.map((_, i) => <div key={i} className="cell mi" style={{ borderRadius: 8 }} aria-label={`Bước ${i + 1}`} role="img"><svg viewBox="0 0 1024 1024" width="100%" style={{ position: 'relative' }}><g transform="translate(52 860) scale(.9 -.9)">{st.slice(0, i + 1).map((s, j) => <path key={j} d={s} fill={j === i ? 'var(--red)' : 'var(--ink)'} />)}</g></svg></div>)}</div></div>;
}
export { mark };
