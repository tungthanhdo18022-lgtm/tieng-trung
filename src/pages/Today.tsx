import { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Brain, Check, ClockCountdown, Exam, Fire, HandWaving, MicrophoneStage, Plus, Repeat, Target } from '@phosphor-icons/react';
import { LESSONS, WORDS, WORD } from '../lib/data';
import { addDays, dayStr, diffDays, parseDay, streak, update, useStore, type PlanTask } from '../lib/store';
import { UNIT, WD, addMore, minsToday, setToday, fmtDay, lessonLabel, simulate, skillVi, soundName, weakSkills, weakSounds, lessonProgress } from '../lib/plan';
import { dueCards, wordIds, wordLevel } from '../lib/srs';
import { Bar, Fold, How, Py, SayWord, Seg, Stroke, ToneCurve } from '../ui/kit';
import { go } from '../App';
import { hash, toneOf } from '../lib/text';

export function taskInfo(t: PlanTask): { title: string; sub: string; how: string[]; href: string; Icon: typeof Brain } {
  if (t.kind === 'review') return { title: `Ôn ${t.n || ''} từ sắp quên`, sub: 'Ôn tập ngắt quãng', Icon: Brain, href: 'hoc/on', how: ['Nhìn chữ hoặc nghe âm, tự trả lời trong đầu trước khi chọn đáp án.', 'Sai thì đọc to từ đó ba lần. Web sẽ cho gặp lại sớm hơn.', 'Luôn làm việc này đầu tiên, lúc đầu óc còn tỉnh táo.'] };
  if (t.kind === 'warm') return { title: t.focus ? `Khởi động miệng: ${soundName(t.focus)}` : 'Khởi động miệng', sub: 'Sửa phát âm', Icon: MicrophoneStage, href: `hoc/pa${t.focus ? '~' + t.focus : ''}`, how: ['Nghe mẫu hai lần, nhìn đường thanh điệu.', 'Thu giọng, xem máy chỉ ra sai ở phụ âm, vần hay thanh.', 'Sửa theo hướng dẫn rồi thu lại. Đạt từ 80 điểm thì sang âm khác.'] };
  if (t.kind === 'weak') return { title: `Vá chỗ yếu: ${skillVi(t.focus || '')}`, sub: 'Dựa trên câu bạn hay sai', Icon: Target, href: `hoc/yeu~${t.focus}`, how: ['Bài này chỉ gồm dạng bạn hay sai gần đây.', 'Làm chậm, đọc kỹ lời giải thích sau mỗi câu.'] };
  if (t.kind === 'back') return { title: 'Ba câu hỏi khi quay lại', sub: 'Khởi động lại', Icon: HandWaving, href: 'hoc/back', how: ['Trả lời theo trí nhớ, không cần tra lại bài.', 'Quên cũng không sao: web dựa vào đó để xếp phần ôn.'] };
  if (t.kind === 'again') return { title: t.n && t.n > 1 ? `Nói lại ${t.n} tình huống cũ` : 'Nói lại một tình huống cũ', sub: 'Kiểm tra trí nhớ lâu dài', Icon: Repeat, href: 'hoc/lai', how: ['Đọc tình huống, tự trả lời trước khi mở gợi ý.', 'Chi tiết đã đổi so với lần trước, nên đừng đọc thuộc câu cũ.'] };
  const u = UNIT.get(t.unit!)!; return { title: u.kind === 'mock' ? u.title : `${u.title}: ${u.lessonTitle}`, sub: lessonLabel(u.lesson), Icon: u.kind === 'mock' ? Exam : BookOpen, href: u.kind === 'mock' ? `de/${u.id}` : `hoc/${u.id}`, how: u.how };
}
const greet = () => { const h = new Date().getHours(); return h < 11 ? 'Chào buổi sáng' : h < 14 ? 'Chào buổi trưa' : h < 18 ? 'Chào buổi chiều' : 'Chào buổi tối'; };
export function Today() {
  const s = useStore((x) => x); const plan = s.plan; const tasks = plan?.tasks || []; const left = tasks.filter((t) => !t.done); const cur = left[0]; const total = tasks.reduce((a, t) => a + t.mins, 0), leftMin = left.reduce((a, t) => a + t.mins, 0);
  const today = dayStr(); const st = streak(s); const log = s.log[today];
  const word = useMemo(() => { const ids = wordIds(s).filter((k) => WORD.has(k)); const pool = ids.length > 5 ? ids.map((k) => WORD.get(k)!) : WORDS.filter((w) => w.lv === 1); return pool[parseInt(hash(today).slice(-5), 36) % pool.length]; }, [today]);
  const sim = useMemo(() => simulate(s), [s.units, s.profile, s.plan?.day]); const mine = wordIds(s), known = mine.filter((k) => ['known', 'solid'].includes(wordLevel(s, k))).length;
  const [ask, setAsk] = useState(() => known >= 30 && s.set.py === 'always' && !localStorage.getItem('han.py')); const shut = () => { localStorage.setItem('han.py', '1'); setAsk(false); };
  const learned = mine.length, goal = WORDS.filter((w) => w.lv <= s.profile.target).length; const wk = Array.from({ length: 7 }, (_, i) => addDays(today, i - ((parseDay(today).getDay() + 6) % 7)));
  const weak = [...weakSounds(s).slice(0, 3).map((x) => ({ n: soundName(x.k), h: `phat-am/${x.k.startsWith('t') ? 'thanh' : 'am'}/${x.k.split(':')[1]}` })), ...weakSkills(s).slice(0, 2).map((x) => ({ n: skillVi(x.k), h: `hoc/yeu~${x.k}` }))];
  const curLesson = cur?.unit ? UNIT.get(cur.unit)?.lesson : undefined; const L = LESSONS.find((l) => l.id === curLesson); const slack = s.profile.date ? diffDays(sim.end, s.profile.date) : null;
  return <div className="stack l">
    <section className="hero">
      <svg className="waves" viewBox="0 0 900 260" preserveAspectRatio="none" aria-hidden="true"><g fill="none" strokeWidth="2" strokeLinecap="round"><path d="M-10 70H230C300 70 300 40 420 40S560 150 640 160 800 80 910 60" stroke="#7fd1b6" strokeOpacity=".45" /><path d="M-10 190C90 188 150 120 260 96S400 210 500 214 640 120 760 118 860 190 910 230" stroke="#f0705e" strokeOpacity=".5" /><path d="M-10 230C120 240 200 160 330 170S520 240 640 236 800 170 910 160" stroke="#8fb0ff" strokeOpacity=".32" /></g></svg>
      <div className="stack">
        <div><p className="mute">{greet()}{s.profile.name ? `, ${s.profile.name}` : ''}. {fmtDay(today, true)}</p>
          <h1 style={{ marginTop: 6 }}>{!tasks.length ? 'Bạn đã học hết lộ trình' : left.length ? `Hôm nay: ${left.length} việc, ${leftMin} phút` : 'Xong bài hôm nay!'}</h1></div>
        {cur ? <p style={{ fontSize: 20 }} className="more">{plan?.note ? plan.note : plan?.light && !s.profile.days.includes(parseDay(today).getDay()) ? 'Hôm nay là ngày nghỉ của bạn. Muốn học thêm thì cứ bắt đầu.' : plan?.light ? 'Đang có nhiều từ sắp quên nên hôm nay chỉ ôn, chưa học mới.' : <>Bắt đầu với <b>{taskInfo(cur).title.toLowerCase().replace('hsk', 'HSK')}</b>.</>}</p> : <p style={{ fontSize: 20 }}>{log ? `${log.n} câu trả lời, đúng ${log.n ? Math.round((log.ok / log.n) * 100) : 0}%. Ngủ đủ giấc để não ghi nhớ nhé.` : 'Hẹn bạn ngày mai.'}</p>}
      </div>
      <div className="day-char"><button className="b" aria-label={`Từ của hôm nay: ${word.zh}`} onClick={() => go('tu/' + encodeURIComponent(word.id))}><Stroke c={[...word.zh][0]} size={innerWidth <= 720 ? 104 : 232} light loop /></button><div className="row sp more"><div><Py p={word.p.split('.')} cls="b day-py" /> <span className="mute">{word.vi}</span></div></div></div>
      <div className="row w acts">{cur ? <a className="btn light" href={`#/${taskInfo(cur).href}`}>{log?.n ? 'Học tiếp' : 'Bắt đầu học'}<ArrowRight size={20} weight="bold" /></a> : <button className="btn light" onClick={addMore}><Plus size={20} weight="bold" />Học thêm một chặng</button>}{cur && tasks.length > left.length && <span className="mute">Đã xong {tasks.length - left.length}/{tasks.length} việc</span>}</div>
    </section>

    {ask && <section className="card row w sp"><p style={{ flex: '1 1 320px' }}><b>Bạn đã nhớ chắc {known} từ.</b> Ẩn pinyin của những từ này để tập nhìn thẳng vào chữ? Chạm vào từ là pinyin hiện lại.</p><div className="row"><button className="btn s p" onClick={() => { update((x) => { x.set = { ...x.set, py: 'new' }; }); shut(); }}>Ẩn từ đã thuộc</button><button className="btn s line" onClick={shut}>Để sau</button></div></section>}
    <div className="grid2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 330px), 1fr))', alignItems: 'start' }}>
      <section className="stack" style={{ gridColumn: 'span 1' }}>
        <div className="row sp"><h2>Học gì, học thế nào</h2><span className="tag n"><ClockCountdown size={18} weight="bold" />{total} phút</span></div>
        <div className="row w" style={{ gap: 8 }}><span className="mute">Hôm nay bạn có</span><Seg v={minsToday(s)} set={setToday} items={[...new Set([5, 10, 20, s.profile.mins, 60])].sort((a, b) => a - b).map((m) => [m, `${m}'`])} /></div>
        <div className="steps">{tasks.map((t) => { const i = taskInfo(t), now = t === cur; return <div key={t.id} className={`step${t.done ? ' done' : now ? ' now' : ''}`}>
          <div className="dot">{t.done ? <Check size={24} weight="bold" /> : <i.Icon size={24} weight={now ? 'fill' : 'duotone'} />}</div>
          <div className="card" style={{ padding: '15px 18px' }}><div className="row sp top"><div className="grow"><p className="mute small">{i.sub} · {t.mins} phút</p><h3 style={{ marginTop: 2, opacity: t.done ? .6 : 1 }}>{i.title}</h3></div><a className={`btn s${now ? ' p' : ''}`} href={`#/${i.href}`}>{t.done ? 'Xem lại' : now ? 'Học' : 'Mở'}</a></div>{!t.done && t.why && <p style={{ marginTop: 6 }}>{t.why}</p>}
            {!t.done && (now ? <div style={{ marginTop: 12 }}><How items={i.how} /></div> : <Fold t="Học thế nào?"><How items={i.how} /></Fold>)}</div></div>; })}</div>
        {!!tasks.length && <button className="btn line" onClick={addMore}><Plus size={20} weight="bold" />Thêm một chặng nữa</button>}
      </section>
      <section className="stack">
        <div className="card stack"><div className="row sp"><h3>Tuần này</h3><span className="tag a"><Fire size={18} weight="fill" />{st} ngày liền</span></div>
          <div className="week">{wk.map((d) => { const l = s.log[d], hit = !!l && (l.n > 0 || l.units.length > 0), off = !s.profile.days.includes(parseDay(d).getDay()); return <div key={d} className={`${hit ? 'hit' : ''}${off && !hit ? ' off' : ''}${d === today ? ' tod' : ''}`} title={l ? `${Math.round(l.sec / 60)} phút, ${l.n} câu` : off ? 'Ngày nghỉ' : ''}><div className="cell zh">{hit ? '学' : ''}</div>{WD[parseDay(d).getDay()]}</div>; })}</div></div>
        <div className="card stack"><div className="row sp"><h3>Đường tới HSK {s.profile.target}</h3><a className="jade b" href="#/lo-trinh">Xem lịch</a></div>
          <div><div className="row sp" style={{ marginBottom: 6 }}><span>{learned} / {goal} từ đã học</span><span className="mute">{known} từ nhớ chắc</span></div><Bar v={learned / goal} /></div>
          <p>{sim.days.length ? <>Với {s.profile.mins} phút mỗi ngày, bạn học xong vào <b>{fmtDay(sim.end)}/{parseDay(sim.end).getFullYear()}</b>.</> : 'Bạn đã học xong toàn bộ bài của mục tiêu này. Giờ chỉ cần ôn và thi thử.'}</p>
          {slack != null && sim.days.length > 0 && <p className={slack >= 5 ? 'jade b' : 'red b'}>{slack >= 5 ? `Kịp ngày thi, còn dư ${slack} ngày để ôn.` : 'Chưa kịp ngày thi. Vào Lộ trình để chỉnh số phút.'}</p>}
          {L && <div className="sunk"><p className="small mute">{lessonLabel(L.id)}</p><p className="b">{L.title}</p><div style={{ marginTop: 8 }}><Bar v={lessonProgress(s, L.id)} /></div></div>}</div>
        {weak.length > 0 && <div className="card stack s"><h3>Bạn đang yếu ở</h3><div className="row w">{weak.map((w) => <a key={w.h} className="btn s" href={`#/${w.h}`}>{w.n}</a>)}</div></div>}
        <div className="card row"><ToneCurve t={toneOf(word.p.split('.')[0])} /><div className="grow"><p className="small mute">Từ của hôm nay</p><a href={`#/tu/${encodeURIComponent(word.id)}`}><span className="zh" style={{ fontSize: 30 }}>{word.zh}</span> <Py p={word.p.split('.')} cls="b" /></a><p>{word.vi}</p></div><SayWord w={word} fill /></div>
        <p className="mute small">{dueCards(s).length ? `Đang có ${dueCards(s).length} từ đến hạn ôn.` : 'Chưa có từ nào đến hạn ôn.'}</p>
      </section>
    </div>
  </div>;
}
