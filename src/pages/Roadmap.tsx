import { useMemo, useState } from 'react';
import { CalendarCheck, Sliders } from '@phosphor-icons/react';
import { LESSONS, PACKS } from '../lib/data';
import { STARTER } from '../content/starter';
import { addDays, dayStr, diffDays, parseDay, update, useStore } from '../lib/store';
import { UNITS, fmtDay, lessonLabel, lessonProgress, minsForDate, nextUnit, replan, simulate, type Unit } from '../lib/plan';
import { Seg } from '../ui/kit';
import { taskInfo } from './Today';

export const KEYCH: Record<string, string> = { 'p0-1': '声', 'p0-2': '口', 'p0-3': '舌', 'p0-4': '音', 'p0-5': '变', 'p0-6': '拼', 'p0-7': '字', 'h1-01': '好', 'h1-02': '叫', 'h1-03': '家', 'h1-04': '几', 'h1-05': '今', 'h1-06': '早', 'h1-07': '学', 'h1-08': '吃', 'h1-09': '买', 'h1-10': '在', 'h1-11': '去', 'h1-12': '电', 'h1-13': '雨', 'h1-14': '看', 'h1-15': '第', 'h2-01': '高', 'h2-02': '球', 'h2-03': '比', 'h2-04': '菜', 'h2-05': '走', 'h2-06': '进', 'h2-07': '考', 'h2-08': '笑', 'h2-09': '飞', 'h2-10': '乐', 'h3-01': '房', 'h3-02': '后', 'h3-03': '春', 'h3-04': '东', 'h3-05': '碗', 'h3-06': '脸', 'h3-07': '鞋', 'h3-08': '课', 'h3-09': '语', 'h3-10': '办', 'h3-11': '船', 'h3-12': '关', 'h3-13': '心', 'h3-14': '网', 'h3-15': '节', 'h3-16': '变', 'h3-17': '更', 'h3-18': '而', 'h3-19': '把', 'h3-20': '新' };
export function LessonCell({ id, title, sub, now }: { id: string; title: string; sub: string; now?: boolean }) {
  const s = useStore((x) => x); const p = lessonProgress(s, id); const cls = p >= 1 ? 'done' : now ? 'now' : p > 0 ? '' : 'todo';
  return <a className={`lc ${cls}`} href={`#/bai/${id}`}><div className="cell">{p > 0 && p < 1 && <div className="fillup" style={{ height: `${p * 100}%` }} />}<span className="zh">{KEYCH[id] || '学'}</span></div><div><span className="small mute">{sub}</span><br /><b>{title}</b></div></a>;
}
const STAGES = [{ k: 0, t: 'Nhập môn', d: 'Pinyin, thanh điệu và cách viết chữ. Đừng bỏ qua: đọc đúng từ đầu tiết kiệm hàng tháng sửa sau này.' }, { k: 1, t: 'HSK 1', d: '300 từ. Giới thiệu bản thân, gia đình, mua sắm, ăn uống, hỏi đường.' }, { k: 2, t: 'HSK 2', d: 'Thêm 200 từ. So sánh, kể chuyện đã qua, nói lý do, bắt đầu viết tay.' }, { k: 3, t: 'HSK 3', d: 'Thêm 500 từ theo 20 chủ đề, mỗi từ có câu ví dụ và bài tập. Giai đoạn này chỉ có từ vựng, chưa có bài hội thoại và ngữ pháp riêng.' }];
export function Roadmap() {
  const s = useStore((x) => x); const [show, setShow] = useState(14); const [view, setView] = useState<'path' | 'cal'>('path');
  const sim = useMemo(() => simulate(s), [s.units, s.profile, s.plan?.day]); const cur = nextUnit(s)?.lesson; const today = dayStr(); const need = useMemo(() => (s.profile.date ? minsForDate(s, s.profile.date) : null), [s.profile.date, s.profile.days, s.profile.target]);
  const by = (k: number) => (k === 0 ? STARTER.map((x) => ({ id: x.id, t: x.title, n: x.no })) : k === 3 ? PACKS.map((x) => ({ id: x.id, t: x.title, n: x.no })) : LESSONS.filter((x) => x.lv === k).map((x) => ({ id: x.id, t: x.title, n: x.no })));
  const slack = s.profile.date ? diffDays(sim.end, s.profile.date) : null; const group = (u: Unit[]) => { const m = new Map<string, Unit[]>(); u.forEach((x) => m.set(x.lesson + (x.kind === 'mock' ? x.id : ''), [...(m.get(x.lesson + (x.kind === 'mock' ? x.id : '')) || []), x])); return [...m.values()]; };
  const setP = (p: Partial<typeof s.profile>) => { update((x) => { x.profile = { ...x.profile, ...p }; }); replan(); };
  return <div className="stack l">
    <div className="stack s"><h1>Lộ trình của bạn</h1><p className="mute" style={{ maxWidth: '62ch' }}>Mỗi ô là một bài. Lịch tự xếp lại mỗi ngày theo những gì bạn đã học, nên nghỉ một hôm cũng không bị rối. Đã biết trước một phần? Làm bài kiểm tra cụm bài, đạt 90% là được bỏ qua cả cụm.</p></div>
    <section className="card grid2" style={{ alignItems: 'center' }}>
      <div className="stack s"><p className="mute">Học xong HSK {s.profile.target} vào</p><p style={{ fontSize: 34, fontWeight: 800, lineHeight: 1.1 }}>{sim.days.length ? `${fmtDay(sim.end)}/${parseDay(sim.end).getFullYear()}` : 'Đã xong!'}</p>
        <p className="mute">{sim.days.length} ngày học nữa, khoảng {Math.max(1, Math.round(sim.days.reduce((a, d) => a + d.mins, 0) / 60))} giờ.</p>
        {slack != null && <p className={slack >= 5 ? 'jade b' : 'red b'}>{slack >= 5 ? `Kịp thi ngày ${fmtDay(s.profile.date)}, dư ${slack} ngày ôn.` : need ? `Để kịp thi ngày ${fmtDay(s.profile.date)}, bạn cần khoảng ${need} phút mỗi ngày.` : `Ngày thi ${fmtDay(s.profile.date)} quá gần cho mục tiêu này. Nên chọn đợt thi sau.`}</p>}</div>
      <div className="stack s"><p className="b row"><Sliders size={20} weight="bold" />Mỗi ngày học</p><Seg v={s.profile.mins} set={(m) => setP({ mins: m })} items={[15, 30, 45, 60, 90].map((m) => [m, `${m} phút`])} /><p className="b" style={{ marginTop: 6 }}>Mục tiêu</p><Seg v={s.profile.target} set={(t) => setP({ target: t })} items={[[1, 'HSK 1'], [2, 'HSK 2'], [3, 'HSK 3']]} /><label className="row w" style={{ marginTop: 6 }}><span className="b">Ngày thi (nếu có)</span><input className="field" style={{ width: 'auto', minHeight: 44 }} type="date" min={addDays(today, 7)} value={s.profile.date} onChange={(e) => setP({ date: e.target.value })} /></label></div>
    </section>
    <Seg v={view} set={setView} items={[['path', 'Các bài học'], ['cal', 'Lịch từng ngày']]} />
    {view === 'path' ? STAGES.map((g) => <section key={g.k} className="stack"><div><h2>{g.t}</h2><p className="mute" style={{ maxWidth: '64ch' }}>{g.d}</p></div><div className="cells">{by(g.k).map((x) => <LessonCell key={x.id} id={x.id} title={x.t} sub={`Bài ${x.n}`} now={cur === x.id} />)}</div>
      {(g.k === 1 || g.k === 2) && <div className="row w">{UNITS.filter((u) => u.kind === 'k' && u.stage === g.k).map((u) => <a key={u.id} className="btn s line" href={`#/hoc/${u.id}`}>{u.title}{s.units[u.id] ? ` (${Math.round((s.units[u.id].score || 0) * 100)}%)` : ''}</a>)}{[1, 2].map((n) => <a key={n} className="btn s" href={`#/de/mock${g.k}-${n}`}>{s.units[`mock${g.k}-${n}`] ? 'Làm lại' : 'Thi thử'} HSK {g.k}, đề {n}</a>)}</div>}</section>)
      : <section className="card"><div className="cal">
        {s.plan?.day === today && <div><div><b className="red">Hôm nay</b><br /><span className="mute small">{fmtDay(today)}</span></div><div className="stack s">{s.plan.tasks.map((t) => <p key={t.id} style={{ opacity: t.done ? .55 : 1 }}>{t.done ? '✓ ' : ''}{taskInfo(t).title}</p>)}</div><span className="mute">{s.plan.tasks.reduce((a, t) => a + t.mins, 0)}'</span></div>}
        {sim.days.slice(0, show).map((d) => <div key={d.day}><div><b>{fmtDay(d.day)}</b></div><div className="stack s">{d.rev > 0 && <p className="mute">Ôn từ sắp quên và khởi động miệng</p>}{group(d.units).map((u) => <p key={u[0].id}><span className="mute">{u[0].kind === 'mock' ? '' : lessonLabel(u[0].lesson) + ': '}</span><b>{u[0].kind === 'mock' ? u[0].title : u[0].lessonTitle}</b>{u[0].kind !== 'mock' && <span className="mute"> · {u.map((x) => x.title.toLowerCase()).join(', ')}</span>}</p>)}</div><span className="mute">{d.mins}'</span></div>)}
      </div>{show < sim.days.length && <button className="btn line wide" style={{ marginTop: 14 }} onClick={() => setShow(show + 28)}><CalendarCheck size={20} weight="bold" />Xem thêm {Math.min(28, sim.days.length - show)} ngày</button>}</section>}
  </div>;
}
