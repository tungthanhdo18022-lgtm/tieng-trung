import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Confetti, X } from '@phosphor-icons/react';
import { FREE, LAB, LESSONS, SCENES, WORD, WORDS, lessonOf, loadChars, pic, wordsOf, type CharInfo, type Lesson, type Word } from '../lib/data';
import { STARTER } from '../content/starter';
import { FINALS, INITIALS, TONES, finLabel } from '../content/sounds';
import { UNIT, UNITS, againDue, lessonLabel, nextUnit, replan, skillVi, soundName } from '../lib/plan';
import { checkWords, clusterSet, comebackSet, freeEx, fromMistake, homework, lessonMix, lessonTest, pairSylEx, quizEx, reviewEx, skillSet, soundSet, speakSyl, starterQuiz, toneSylEx, type Ex } from '../lib/exercises';
import { clearRun, loadRun, saveRun } from '../lib/run';
import { charsFor } from '../lib/han';
import { addCard, dueCards, grade } from '../lib/srs';
import { autoplayOn, dayStr, finishTask, finishUnit, getState, logProof, logTime, scheduleAgain, update } from '../lib/store';
import { decode, isHan, markWord, sample, shuffle, surface } from '../lib/text';
import { playSent, playSeq, playWord, sentUrl, stop, wordUrl } from '../lib/audio';
import { Bar, Py, SaySent, SayWord, Sent, Speak, Stroke, ToneCurve } from '../ui/kit';
import { ExView, WriteQuiz } from '../ui/ExView';
import { GrammarPoint } from '../ui/Grammar';
import { Speaker } from '../ui/Speaker';
import { StarterBlocks } from '../ui/StarterBlocks';
import { DialogueView, VocabGuide } from './Lesson';
import { CAST, SceneView } from '../ui/Scene';
import { LabCheck } from '../ui/Lab';
import { MeasureOf } from '../ui/Measure';
import { taskInfo } from './Today';
import { go } from '../App';

type Step = { k: 'guide'; L: Lesson; a: number; b: number } | { k: 'word'; w: Word } | { k: 'ex'; e: Ex; again?: boolean; test?: boolean } | { k: 'dl' | 'dr' | 'role'; L: Lesson } | { k: 'g'; L: Lesson; i: number } | { k: 'char'; c: string; h: string } | { k: 'scene'; id: string } | { k: 'lab'; id: string } | { k: 'blocks'; id: string } | { k: 'sound'; s: string } | { k: 'msg'; t: string; p: string };
type Job = { title: string; sub: string; steps: Step[]; unit?: string; task?: string; test?: boolean; gate?: boolean; srs?: boolean; learn?: Word[] };
const ex = (a: Ex[], test?: boolean): Step[] => a.map((e) => ({ k: 'ex', e, test }));
const quietly = (j: Job | null, id: string): Job | null => (j && getState().profile.quiet && !id.startsWith('pa') ? { ...j, steps: j.steps.filter((x) => x.k !== 'role' && !(x.k === 'ex' && x.e.kind === 'speak')) } : j);
function build(id: string): Job | null {
  const s = getState();
  if (id === 'on' || id === 'sao') { const due = id === 'sao' ? s.star : dueCards(s); const t = s.plan?.tasks.find((x) => x.kind === 'review'); const ids = due.filter((x) => WORD.has(x.replace(/#[nv]$/, ''))).slice(0, id === 'sao' ? 30 : t && !t.done ? t.n || 20 : 20); return { title: id === 'sao' ? 'Ôn từ đã đánh dấu' : 'Ôn từ sắp quên', sub: `${ids.length} từ`, srs: true, task: id === 'on' ? 'rev' : undefined, steps: ex(ids.map((x) => reviewEx(x, s.cards[x]))) }; }
  if (id.startsWith('pa')) { const k = id.split('~')[1] || shuffle(['t:3', 't:2', 'i:zh', 'i:q', 'i:x', 'f:v', 'i:c', 'f:ing'])[0]; const x = soundSet(k); return { title: `Luyện ${soundName(k)}`, sub: 'Sửa phát âm', task: 'warm', steps: [{ k: 'sound', s: k }, ...ex(x.listen.slice(0, 4)), ...ex(x.speak)] }; }
  if (id.startsWith('yeu~')) { const k = id.slice(4); return { title: `Luyện ${skillVi(k)}`, sub: '12 câu chọn riêng cho bạn', task: 'weak', steps: ex(skillSet(k)) }; }
  if (id === 'sai' || id.startsWith('sai~')) { const k = id.slice(4); const es = s.wrong.filter((x) => !x.fixed && (!k || x.id === k)).map(fromMistake).filter(Boolean).slice(0, 15) as Ex[]; return { title: 'Sổ câu sai', sub: `${es.length} câu`, steps: ex(es) }; }
  if (id === 'back') return { title: 'Chào bạn quay lại', sub: 'Ba câu xem bạn còn nhớ gì', task: 'back', steps: ex(comebackSet()) };
  if (id === 'lai') { const g = againDue(s).slice(0, s.plan?.tasks.find((x) => x.kind === 'again')?.n || 3); return { title: 'Thử lại tình huống cũ', sub: `${g.length} tình huống`, task: 'again', steps: g.map((x) => { const f = FREE.find((y) => y.id === x.id); return f ? ({ k: 'ex', e: freeEx(f) } as Step) : ({ k: LAB.some((y) => y.id === x.id) ? 'lab' : 'scene', id: x.id } as Step); }) }; }
  if (id.startsWith('nv~')) { const sc = SCENES.find((x) => x.id === id.slice(3)); return sc ? { title: 'Đóng vai', sub: sc.t, steps: [{ k: 'scene', id: sc.id }] } : null; }
  const u = UNIT.get(id); if (!u) return null; const base = { title: u.title, sub: `${lessonLabel(u.lesson)}: ${u.lessonTitle}`, unit: id };
  const S = STARTER.find((x) => x.id === u.lesson); if (S) return u.kind === 'learn' ? { ...base, steps: [{ k: 'blocks', id: S.id }, ...ex(S.speak.slice(0, 5).map(speakSyl))] } : { ...base, steps: ex([...sample(S.listen.tone || [], 8).map(toneSylEx), ...sample(S.listen.pair || [], 9).map(pairSylEx), ...S.quiz.map(starterQuiz)]) };
  const ws = wordsOf(u.lesson), L = lessonOf(u.lesson); const half = L ? 10 : 13; const part = u.kind === 'w1' ? ws.slice(0, half) : ws.slice(half);
  if (u.kind === 'w1' || u.kind === 'w2') { const steps: Step[] = []; const G = L?.guide.length || 0, m = Math.ceil(G / 2); if (L && G) steps.push({ k: 'guide', L, a: u.kind === 'w1' ? 0 : m, b: u.kind === 'w1' ? m : G }); for (let i = 0; i < part.length; i += 5) { const g = part.slice(i, i + 5); steps.push(...g.map((w) => ({ k: 'word', w }) as Step), ...ex(checkWords(g, 0))); } steps.push({ k: 'msg', t: 'Nhớ lại lần cuối', p: 'Lần này khó hơn: bạn phải tự nhớ ra chữ, thanh điệu và cách gõ.' }, ...ex(checkWords(part, 1))); return { ...base, steps, learn: part }; }
  if (!L) return { ...base, steps: ex(lessonMix(u.lesson)) };
  if (u.kind === 'd') return { ...base, steps: [{ k: 'dl', L }, ...ex(L.questions.map((q) => ({ ...starterQuiz({ q: q.q, a: q.a, why: 'Nghe lại đoạn hội thoại ở bước sau để tìm câu này.' }), skill: 'listen' }))), { k: 'dr', L }, { k: 'role', L }] };
  if (u.kind === 'g') return { ...base, steps: [...L.grammar.map((_, i) => ({ k: 'g', L, i }) as Step), { k: 'msg', t: 'Dùng thử ngay', p: 'Chọn từ đúng cho từng câu. Sai cũng không sao, mỗi câu đều có lời giải thích.' }, ...ex(shuffle(L.quiz).map(quizEx))] };
  if (u.kind === 'c') return { ...base, steps: L.chars.map(([c, h]) => ({ k: 'char', c, h })) };
  if (u.kind === 'v') return { ...base, steps: ex(homework(L.id)) };
  if (u.kind === 's') return { ...base, steps: SCENES.filter((x) => x.l === L.id).map((x) => ({ k: 'scene', id: x.id })) };
  if (u.kind === 'k') return { ...base, test: true, steps: ex(clusterSet(L.lv, L.no), true) };
  if (u.kind === 't') return { ...base, test: true, gate: true, steps: ex(lessonTest(L.id), true) };
  return { ...base, steps: ex(lessonMix(L.id)) };
}
type Tally = { ok: number; n: number; miss: Map<string, number>; wrong: Ex[]; sk: Record<string, [number, number]>; t: number; t0: number };
export function Runner({ id }: { id: string }) {
  const job = useMemo(() => quietly(build(id), id), [id]); const old = useMemo(() => (job && !job.srs && id !== 'lai' && id !== 'back' ? loadRun<Step>(id) : null), [id]); const [q, setQ] = useState<Step[]>(old?.q || job?.steps || []); const [i, setI] = useState(old?.i || 0); const [end, setEnd] = useState(false); const [ask, setAsk] = useState(false); const [back, setBack] = useState(!!old); const R = useRef<Tally>({ ok: old?.ok || 0, n: old?.n || 0, miss: new Map(old?.miss || []), wrong: [], sk: {}, t: Date.now(), t0: Date.now() }); const n0 = job?.steps.length || 0;
  useEffect(() => { const h = setInterval(() => { if (!document.hidden) { const now = Date.now(); logTime(Math.min(20, Math.round((now - R.current.t) / 1000))); R.current.t = now; } else R.current.t = Date.now(); }, 15000); return () => { clearInterval(h); stop(); }; }, []);
  useEffect(() => { if (!job || job.srs || !i || end) return; const r = R.current; saveRun<Step>(id, { i, q, ok: r.ok, n: r.n, miss: [...r.miss], ts: Date.now() }); }, [i, end]);
  if (!job) return <Empty t="Không tìm thấy bài này" p="Có thể đường dẫn đã cũ." />;
  if (!q.length) return <Empty t={id === 'on' ? 'Hôm nay chưa có từ nào cần ôn' : 'Chưa có gì ở đây'} p={id === 'on' ? 'Web sẽ nhắc khi có từ sắp quên. Học thêm bài mới nhé.' : 'Hãy học thêm vài bài rồi quay lại.'} task={job.task} />;
  const finish = () => { const r = R.current; logTime(Math.min(20, Math.round((Date.now() - r.t) / 1000))); const score = r.n ? r.ok / r.n : 1; if (job.learn) job.learn.forEach((w) => addCard(w.id, !(r.miss.get(w.id)! > 1))); if (job.unit && !(job.gate && score < 0.8)) finishUnit(job.unit, r.n ? score : undefined); if (job.task) finishTask(job.task); clearRun(id); setEnd(true); };
  const restart = () => { clearRun(id); stop(); const j = quietly(build(id), id)!; R.current = { ...R.current, ok: 0, n: 0, miss: new Map(), wrong: [], sk: {} }; setQ(j.steps); setI(0); setBack(false); };
  const next = () => { stop(); if (i + 1 >= q.length) finish(); else setI(i + 1); };
  const answered = (st: Extract<Step, { k: 'ex' }>, ok: boolean, hint: boolean) => { const r = R.current; const w = st.e.word; setBack(false); if (!st.again && !(st.e.kind === 'speak' && hint)) { r.n++; if (ok) r.ok++; const c = r.sk[st.e.skill] || [0, 0]; r.sk[st.e.skill] = [c[0] + (ok ? 1 : 0), c[1] + 1]; const key = st.e.card || w; if (job.srs && key && WORD.has(key.replace(/#[nv]$/, ''))) grade(key, !ok ? 1 : hint ? 2 : 3); }
    const f = st.e.free; if (f && !st.again) { logProof(f.l, ok, hint, ''); scheduleAgain(f.id.replace(/~\d$/, '~2'), ok, hint); }
    if (id.startsWith('sai') && ok && !hint) update((s) => { s.wrong = s.wrong.map((m) => (m.id === st.e.id ? { ...m, fixed: true } : m)); });
    if (!ok) { if (w) r.miss.set(w, (r.miss.get(w) || 0) + 1); if (!st.again) r.wrong.push(st.e); if (!job.test && q.filter((x) => x.k === 'ex' && x.e.id === st.e.id).length < (f ? 2 : 3)) { const at = Math.min(q.length, i + 5); setQ([...q.slice(0, at), { ...st, again: true }, ...q.slice(at)]); stop(); setI(i + 1); return; } } next(); };
  if (end) return <Done job={job} r={R.current} id={id} />;
  const st = q[i]; const isEx = st.k === 'ex';
  return <div className="runner" role="main"><header className="run-top"><button className="ib" aria-label="Thoát bài học" onClick={() => (i ? setAsk(true) : go(job.unit ? 'bai/' + UNIT.get(job.unit)!.lesson : ''))}><X size={24} weight="bold" /></button><div className="grow"><Bar v={i / q.length} /></div><span className="mute num small" title={job.sub}>{i + 1}/{q.length}</span></header>
    {isEx ? <ExView key={i + st.e.id} e={st.e} test={st.test} onNext={(ok, h) => answered(st, ok, h)} /> : <><div className="run-body" key={i}><div className="run-in"><StepView st={st} next={next} /></div></div><div className="run-foot"><div className="row sp">{i > 0 && q[i - 1].k !== 'ex' ? <button className="btn s" onClick={() => { stop(); setI(i - 1); }}><ArrowLeft size={18} weight="bold" />Trước</button> : <span className="mute small">{n0 !== q.length ? 'Câu sai sẽ quay lại' : job.title}</span>}<button className="btn p" onClick={next}>{st.k === 'word' ? 'Đã đọc to' : st.k === 'char' ? 'Chữ tiếp' : 'Tiếp tục'}<ArrowRight size={20} weight="bold" /></button></div></div></>}
    {back && <div className="toast" role="status"><span>Học tiếp từ bước {i + 1}</span><button className="b" onClick={restart}>Làm lại từ đầu</button><button className="ib" aria-label="Đóng" onClick={() => setBack(false)}><X size={18} weight="bold" /></button></div>}
    {ask && <div className="sheet-bg" onClick={() => setAsk(false)}><div className="sheet" role="alertdialog" aria-label="Thoát bài?" onClick={(e) => e.stopPropagation()}><h2>Dừng ở đây?</h2><p>Bạn đang ở bước {i + 1}/{q.length}. {job.srs ? 'Các từ đã trả lời được ghi nhận, phần còn lại để lần sau.' : 'Lần sau mở lại, web sẽ đưa bạn về đúng bước này.'}</p><div className="row w"><button className="btn p" onClick={() => setAsk(false)}>Học tiếp</button><button className="btn" onClick={() => go(job.unit ? 'bai/' + UNIT.get(job.unit)!.lesson : '')}>Thoát</button></div></div></div>}
  </div>;
}
function StepView({ st, next }: { st: Exclude<Step, { k: 'ex' }>; next: () => void }) {
  if (st.k === 'guide') return <><h1>Hiểu nhóm từ trước khi học</h1><p className="mute">Đọc 1–2 phút để biết khi nào dùng từ nào. Chạm vào từ bất kỳ để xem nghĩa.</p><VocabGuide L={st.L} from={st.a} to={st.b} /></>;
  if (st.k === 'word') return <WordCard w={st.w} />;
  if (st.k === 'msg') return <div className="stack s c" style={{ paddingTop: '16vh' }}><h1>{st.t}</h1><p className="mute" style={{ fontSize: 20 }}>{st.p}</p></div>;
  if (st.k === 'g') return <GrammarPoint g={st.L.grammar[st.i]} n={st.i} />;
  if (st.k === 'blocks') { const S = STARTER.find((x) => x.id === st.id)!; return <><header><h1>{S.title}</h1><p className="mute">{S.sub}</p></header><StarterBlocks S={S} /></>; }
  if (st.k === 'char') return <CharStep c={st.c} h={st.h} />;
  if (st.k === 'lab') return <LabCheck sc={LAB.find((x) => x.id === st.id)!} />;
  if (st.k === 'scene') { const sc = SCENES.find((x) => x.id === st.id)!; return <SceneView sc={sc} />; }
  if (st.k === 'sound') return <SoundIntro k={st.s} />;
  if (st.k === 'dl') return <Listen L={st.L} />;
  if (st.k === 'dr') return <ReadAlong L={st.L} />;
  return <RolePlay L={st.L} next={next} />;
}
export function useChar(c: string) { const [d, set] = useState<{ i?: CharInfo; rads: Record<string, [string, string]>; map: Map<string, CharInfo> } | null>(null); useEffect(() => { let ok = true; loadChars().then((x) => ok && set({ i: x.map.get(c), rads: x.rads, map: x.map })).catch(() => {}); return () => { ok = false; }; }, [c]); return d; }
/** giải thích cấu tạo chữ: bộ, phần nghĩa, phần âm */
export function CharNote({ c }: { c: string }) {
  const d = useChar(c); const i = d?.i; if (!i || !d) return null; const r = d.rads[i.rad], sm = d.rads[i.sem] || (d.map.get(i.sem) && [d.map.get(i.sem)!.hv, '']);
  return <p><b className="zh" style={{ fontSize: 24 }}>{c}</b> <span className="mute">({i.hv})</span>{r && <>: bộ <b className="zh" style={{ fontSize: 22 }}>{i.rad}</b> {r[0]} ({r[1]})</>}{i.type === 'p' && i.sem && i.pho ? <>. Phần <span className="zh">{i.sem}</span>{sm && sm[1] && i.sem !== i.rad ? ` (${sm[1]})` : ''} gợi nghĩa, phần <span className="zh">{i.pho}</span>{i.phoPy ? ` (${i.phoPy})` : ''} gợi âm.</> : i.dec && !/^[？]/.test(i.dec) && [...i.dec].filter((x) => x >= '⺀').length > 1 ? <>. Ghép từ <span className="zh">{[...i.dec].filter((x) => x >= '⺀' && !(x >= '⿰' && x <= '⿿')).join(' + ')}</span>.</> : '.'}</p>;
}
function WordCard({ w }: { w: Word }) {
  const p = w.p.split('.'); const [say, setSay] = useState(false); const cs = [...w.zh].filter(isHan);
  useEffect(() => { setSay(false); if (!autoplayOn()) return; let on = true; const t = setTimeout(async () => { await playWord(w.zh, p, w.lv); if (!on) return; await new Promise((r) => setTimeout(r, 500)); if (on) playSent(w.ex); }, 280); return () => { on = false; clearTimeout(t); }; }, [w.id]);
  return <div className="word"><div className="card stack"><div className="row top"><div className="grow"><p className="zh big" lang="zh-CN">{w.zh}</p><Py p={p} /><p style={{ fontSize: 25, fontWeight: 700, marginTop: 6 }}>{w.vi}</p>{w.hv && <p className="mute">Hán Việt: <b>{w.hv}</b></p>}<MeasureOf zh={w.zh} /></div>{pic(w.id) && <img src={pic(w.id)!} alt="" width={96} height={96} style={{ width: 'clamp(70px,20vw,112px)', height: 'auto' }} />}</div>
    <div className="row w"><SayWord w={w} fill /><Speak slow onPlay={() => playWord(w.zh, p, w.lv, 0.65)} />{p.map((s, i) => <ToneCurve key={i} t={+s.slice(-1)} w={44} />)}{!getState().profile.quiet && <button className="btn s" onClick={() => setSay(!say)}>{say ? 'Ẩn phần nói' : 'Thử nói'}</button>}</div></div>
    {say && <div className="card"><Speaker syls={surface([{ t: w.zh, p }])[0]} chars={cs} refUrl={wordUrl(w.zh, p)} /></div>}
    <div className="card stack s"><p className="mute b">Trong câu</p><div className="row"><div className="grow"><Sent s={w.ex} size={2} hl={w.zh} /><p style={{ marginTop: 6 }}>{w.ev}</p></div><SaySent s={w.ex} /></div>{w.tip && <p className="sunk"><b className="pri">Mẹo nhớ:</b> {w.tip}</p>}</div>
    <div className="card stack s"><p className="mute b">Chữ này ghép thế nào</p>{cs.map((c, i) => <CharNote key={i} c={c} />)}</div></div>;
}
function CharStep({ c, h }: { c: string; h: string }) {
  const [m, setM] = useState<0 | 1 | 2>(0); const [sc, setSc] = useState<number | null>(null); useEffect(() => { setM(0); setSc(null); }, [c]);
  const w = WORDS.find((x) => x.zh === c) || WORDS.find((x) => x.zh.includes(c)); const d = useChar(c);
  return <div className="stack"><div className="row top w"><Stroke c={c} size={150} auto onClick /><div className="grow stack s" style={{ minWidth: 200 }}><p style={{ fontSize: 20 }}>{h}</p>{d?.i && <CharNote c={c} />}{w && <div className="row"><SayWord w={w} /><p><span className="zh" style={{ fontSize: 26 }}>{w.zh}</span> <Py p={w.p.split('.')} cls="b" /> {w.vi}</p></div>}</div></div>
    <div className="card stack s"><h3 className="c">{m === 0 ? 'Lần 1: viết theo nét mờ' : m === 1 ? 'Lần 2: tự nhớ và viết' : 'Xong chữ này!'}</h3>{m < 2 ? <WriteQuiz key={c + m} c={c} guided={m === 0} onDone={(x) => { if (m === 0) setTimeout(() => setM(1), 700); else { setSc(x); setM(2); } }} /> : <p className="c" style={{ fontSize: 20 }}>{sc === 0 ? 'Không sai nét nào. Tuyệt vời!' : `Sai ${sc} lần. ${sc! > 3 ? 'Nên viết lại một lần nữa.' : 'Khá tốt.'}`} <button className="pri b" onClick={() => setM(1)}>Viết lại</button></p>}</div></div>;
}
export function SoundIntro({ k }: { k: string }) {
  const [a, b] = k.split(':'); if (a === 't') { const t = TONES[+b - 1]; return <><h1>{t.name}</h1><div className="card stack"><div className="row"><ToneCurve t={t.id} w={110} /><Speak fill onPlay={() => playWord(t.w[0], [t.w[1]])} /><p className="zh" style={{ fontSize: 50 }}>{t.w[0]}</p></div><p style={{ fontSize: 20 }}>{t.like}</p><p><b>Cách đọc:</b> {t.how}</p><p><b className="red">Dễ sai:</b> {t.err}</p></div></>; }
  const s = (a === 'i' ? INITIALS : FINALS).find((x) => x.id === b); if (!s) return null; return <><h1>{a === 'i' ? 'Âm' : 'Vần'} {a === 'f' ? finLabel(s.id) : s.id}</h1><div className="card stack"><p style={{ fontSize: 20 }}>{s.like}</p><p><b>Đặt môi lưỡi:</b> {s.how}</p><p><b className="red">Dễ sai:</b> {s.err}</p><div className="row w">{s.ex.map((x) => <span key={x} className="row" style={{ gap: 2 }}><Speak onPlay={() => playWord('', [x])} /><Py p={[x]} cls="b" /></span>)}</div></div></>;
}
function Listen({ L }: { L: Lesson }) {
  const [on, setOn] = useState(-1); const [n, setN] = useState(0); const play = () => playSeq(L.dialogue.map(([r, z]) => [z, r]), setOn).then((ok) => { setOn(-1); if (ok) setN((x) => x + 1); });
  return <><h1>{L.scene}</h1><p>Nghe cả đoạn khi chưa nhìn chữ. Không cần hiểu hết, chỉ cần đoán: ai đang nói, họ nói về chuyện gì?</p><div className="card stack" style={{ justifyItems: 'center' }}><button className="btn p" onClick={play}>{n ? 'Nghe lại' : 'Nghe cả đoạn'}</button><div className="row w" style={{ justifyContent: 'center' }}>{L.dialogue.map(([r], i) => <span key={i} className={`ava ${CAST[r]?.[1]}`} style={{ opacity: on === i ? 1 : .4, transform: on === i ? 'scale(1.15)' : '', transition: '.2s' }}>{CAST[r]?.[0][0]}</span>)}</div><p className="mute">{n ? `Đã nghe ${n} lượt. Nên nghe 2 lượt.` : 'Sẵn sàng thì bấm nghe'}</p></div></>;
}
function ReadAlong({ L }: { L: Lesson }) { const [on, setOn] = useState(-1); const [vi, setVi] = useState(true); return <><div className="row sp w"><h1>Đọc theo từng câu</h1><div className="row w"><button className="btn s" onClick={() => setVi(!vi)}>{vi ? 'Che tiếng Việt' : 'Hiện tiếng Việt'}</button><button className="btn s" onClick={() => playSeq(L.dialogue.map(([r, z]) => [z, r]), setOn).then(() => setOn(-1))}>Nghe cả đoạn</button></div></div><p className="mute">Bấm loa từng câu, rồi nhại lại đúng độ cao và nhịp. Chạm vào từ để xem nghĩa.</p><DialogueView L={L} on={on} hide={{ vi: !vi }} />{L.note && <p className="sunk"><b className="pri">Mẹo văn hóa:</b> {L.note}</p>}</>; }
function RolePlay({ L }: { L: Lesson; next: () => void }) {
  const roles = [...new Set(L.dialogue.map((d) => d[0]))]; const [role, setRole] = useState<string | null>(null); const [i, setI] = useState(0); const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!role || i >= L.dialogue.length) return; const [r, z] = L.dialogue[i]; if (r !== role) { let on = true; playSeq([[z, r]]).then((ok) => { if (on && ok) setI((x) => x + 1); }); return () => { on = false; }; } box.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [role, i]);
  if (!role) return <><h1>Đóng vai</h1><p>Chọn vai của bạn. Web đọc vai còn lại, đến lượt bạn thì bấm micro và nói.</p><div className="opts two">{roles.map((r) => <button key={r} className="opt" onClick={() => { setI(0); setRole(r); }}><span className={`ava ${CAST[r]?.[1]}`}>{CAST[r]?.[0][0]}</span>{CAST[r]?.[0] || r}</button>)}</div><p className="mute">Không tiện nói lúc này thì bấm Tiếp tục để hoàn thành.</p></>;
  const done = i >= L.dialogue.length;
  return <><div className="row sp"><h1>Bạn là {CAST[role]?.[0]}</h1><button className="btn s" onClick={() => setRole(null)}>Đổi vai</button></div><div className="stack s">{L.dialogue.slice(0, i + 1).map(([r, z, vi], j) => { const me = r === role, cur = j === i; const S = surface(decode(z)).flat(); return <div className="say" key={j}><div className={`ava ${CAST[r]?.[1]}`}>{CAST[r]?.[0][0]}</div><div className={`bub${cur ? ' on' : ''}`} ref={cur ? box : undefined}><Sent s={z} /><p className="mute">{vi}</p>{me && cur && <div className="stack" style={{ marginTop: 14 }}><Speaker syls={S} chars={decode(z).flatMap((k) => (k.p.length ? charsFor(k.t, k.p.length) : []))} refUrl={sentUrl(z, r)} /><div className="row" style={{ justifyContent: 'center' }}><SaySent s={z} role={r} /><button className="btn s p" onClick={() => setI(i + 1)}>Câu tiếp</button></div></div>}</div></div>; })}</div>{done && <p className="sunk c b">Bạn vừa tự nói hết một đoạn hội thoại tiếng Trung!</p>}</>;
}
function Empty({ t, p, task }: { t: string; p: string; task?: string }) { return <div className="runner"><span /><div className="run-body"><div className="run-in mid c" style={{ justifyItems: 'center' }}><h1>{t}</h1><p className="mute">{p}</p><button className="btn p" onClick={() => { if (task) finishTask(task); go(''); }}>Về trang Hôm nay</button></div></div><span /></div>; }
function Done({ job, r, id }: { job: Job; r: Tally; id: string }) {
  const s = getState(); const pct = r.n ? Math.round((r.ok / r.n) * 100) : null; const fail = job.gate && pct != null && pct < 80; const left = s.plan?.day === dayStr() ? s.plan.tasks.find((t) => !t.done) : undefined; const nu = nextUnit(s); const min = Math.max(1, Math.round((Date.now() - r.t0) / 60000)); const href = left ? taskInfo(left).href : ''; const u = job.unit ? UNIT.get(job.unit) : undefined; const cl = u?.kind === 'k' ? LESSONS.filter((l) => l.lv === u.stage && l.no > +u.id.split('-')[1] - 5 && l.no <= +u.id.split('-')[1]) : []; const skip = cl.length > 0 && pct != null && pct >= 90 && cl.some((l) => UNITS.some((x) => x.lesson === l.id && !s.units[x.id])); const [did, setDid] = useState(false); const passAll = () => { for (const l of cl) { for (const x of UNITS.filter((y) => y.lesson === l.id && y.kind !== 'k' && y.kind !== 'mock')) if (!s.units[x.id]) update((k) => { k.units = { ...k.units, [x.id]: { day: dayStr() } }; }); wordsOf(l.id).forEach((w) => addCard(w.id)); } replan(); setDid(true); }; const sk = Object.entries(r.sk).filter(([, v]) => v[1] > 0); const low = sk.filter(([, v]) => v[1] >= 2 && v[0] / v[1] < 0.7).sort((x, y) => x[1][0] / x[1][1] - y[1][0] / y[1][1])[0]; const colors = ['var(--t1)', 'var(--t2)', 'var(--t3)', 'var(--t4)'];
  return <div className="runner"><span /><div className="run-body" style={{ position: 'relative' }}>{!fail && <div className="confetti" aria-hidden="true">{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, background: colors[i % 4], animationDelay: `${(i % 9) * 0.13}s` }} />)}</div>}<div className="run-in mid"><div className="c stack s" style={{ justifyItems: 'center' }}><Confetti size={58} weight="duotone" className="pri" /><h1>{fail ? 'Gần được rồi!' : job.gate ? 'Qua bài!' : 'Xong một chặng!'}</h1><p className="mute" style={{ fontSize: 20 }}>{fail ? 'Cần từ 80% để qua bài. Hãy làm lại phần Luyện tập rồi thi lại.' : job.sub}</p></div>
    <div className="card facts c">{pct != null && <div className="fact"><b className={pct >= 80 ? 'jade' : 'red'}>{pct}%</b>trả lời đúng</div>}<div className="fact"><b>{min}'</b>thời gian học</div>{job.learn && <div className="fact"><b>+{job.learn.length}</b>từ vào lịch ôn</div>}{job.srs && <div className="fact"><b>{r.n}</b>từ đã ôn</div>}</div>
    {job.test && sk.length > 1 && <div className="card stack s"><h3>Từng kỹ năng</h3>{sk.map(([k, v]) => <div key={k} className="sk"><span>{skillVi(k)}</span><Bar v={v[0] / v[1]} /><span className="num mute">{v[0]}/{v[1]}</span></div>)}{low ? <div className="row sp w sunk"><p>Nên luyện thêm phần <b>{skillVi(low[0])}</b>.</p><button className="btn s" onClick={() => go('hoc/yeu~' + low[0])}>Luyện ngay</button></div> : <p className="mute">Các phần khá đều nhau.</p>}</div>}
    {skip && <div className="card stack s"><h3>Bạn đã nắm chắc cụm bài này</h3><p>Có thể bỏ qua phần chưa học trong {cl.length} bài. Từ vựng vẫn vào lịch ôn để giữ trí nhớ.</p>{did ? <p className="jade b">Đã đánh dấu xong.</p> : <div><button className="btn s p" onClick={passAll}>Bỏ qua {cl.length} bài này</button></div>}</div>}
    {r.wrong.length > 0 && <div className="card stack s"><h3>Xem lại chỗ sai</h3>{[...new Map(r.wrong.map((e) => [e.id, e])).values()].slice(0, 8).map((e) => { const w = e.word ? WORD.get(e.word) : undefined; return <div key={e.id} className="row" style={{ borderTop: '1px solid var(--line)', paddingTop: 8 }}>{w ? <><span className="zh" style={{ fontSize: 26 }}>{w.zh}</span><p className="grow"><b>{markWord(w.p.split('.'))}</b> <span className="mute">{w.vi}</span></p><SayWord w={w} /></> : <><p className="grow">{e.after?.vi || e.ask}<br /><b className="jade">{e.answer}</b></p>{e.after && <SaySent s={e.after.zh} />}</>}</div>; })}</div>}</div></div>
    <div className="run-foot"><div className="row w" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={() => go('')}>Về Hôm nay</button>{fail ? <button className="btn p" onClick={() => go('hoc/' + id.replace(/:t$/, ':x'))}>Luyện tập lại</button> : left ? <button className="btn p" onClick={() => go(href)}>Việc tiếp theo<ArrowRight size={20} weight="bold" /></button> : nu && job.unit ? <button className="btn p" onClick={() => go(nu.kind === 'mock' ? 'de/' + nu.id : 'hoc/' + nu.id)}>Học thêm</button> : null}</div></div></div>;
}
