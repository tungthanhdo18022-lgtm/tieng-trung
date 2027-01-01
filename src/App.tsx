import { useEffect, useState } from 'react';
import { Barbell, BookOpenText, Books, ChartLineUp, Exam, GearSix, Headphones, House, List, Microphone, Path } from '@phosphor-icons/react';
import { useStore } from './lib/store';
import { setRate, setSfx, stop } from './lib/audio';
import { ensurePlan } from './lib/plan';
import { Today } from './pages/Today';
import { Roadmap } from './pages/Roadmap';
import { LessonPage } from './pages/Lesson';
import { Runner } from './pages/Runner';
import { Pronounce } from './pages/Pronounce';
import { Vocab, WordPage } from './pages/Vocab';
import { Talk } from './pages/Talk';
import { Practice } from './pages/Practice';
import { ExamHub, ExamRun } from './pages/Exam';
import { Guide } from './pages/Guide';
import { SettingsPage } from './pages/Settings';
import { Onboard } from './pages/Onboard';
import { Progress } from './pages/Progress';
import { Library, Reading } from './pages/Library';
import { Notebook } from './pages/Notebook';
import { Assign } from './pages/Assign';
import { Sheet } from './ui/kit';

const read = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('?')[0].split('/');
export const go = (h: string) => { location.hash = '#/' + h; };
const NAV = [['', 'Hôm nay', House], ['lo-trinh', 'Lộ trình', Path], ['phat-am', 'Phát âm', Microphone], ['tu-vung', 'Từ vựng', Books], ['luyen', 'Luyện tập', Barbell], ['nghe-noi', 'Nghe và nói', Headphones], ['thi', 'Thi thử', Exam], ['tien-bo', 'Tiến bộ', ChartLineUp], ['cach-hoc', 'Cách học', BookOpenText], ['cai-dat', 'Cài đặt', GearSix]] as const;
const Logo = () => <a className="logo" href="#/"><svg width="42" height="42" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="17" fill="#ff7a14" /><path d="M36 13c2-7 9-9 15-7-1 7-7 11-15 7Z" fill="#17913f" /><path d="M13 27h38" stroke="#fff" strokeWidth="5.4" strokeLinecap="round" fill="none" /><path d="M13 51C21 50 25 37 32 37s6 10 11 10 6-6 8-10" stroke="#fff" strokeWidth="5.4" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg><span>Hán Mỗi Ngày</span></a>;
export function App() {
  const [r, setR] = useState(read); const set = useStore((s) => s.set); const done = useStore((s) => s.profile.done);
  useEffect(() => { const f = () => { stop(); setR(read()); window.scrollTo(0, 0); }; window.addEventListener('hashchange', f); const v = () => { if (!document.hidden) ensurePlan(); }; document.addEventListener('visibilitychange', v); return () => { window.removeEventListener('hashchange', f); document.removeEventListener('visibilitychange', v); }; }, []);
  useEffect(() => { setRate(set.rate); setSfx(set.sfx); const m = matchMedia('(prefers-color-scheme: dark)'); const f = () => { document.documentElement.dataset.theme = set.theme === 'dark' || (set.theme === 'auto' && m.matches) ? 'dark' : 'light'; }; f(); document.documentElement.dataset.size = String(set.size || 0); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [set]);
  const [a, b] = r; const [more, setMore] = useState(false);
  if (!done && a !== 'giao') return <Onboard />;
  if (a === 'hoc') return <Runner key={b} id={b} />;
  if (a === 'de') return <ExamRun key={b} id={b} />;
  const on = a === 'bai' ? 'lo-trinh' : a === 'tu' ? 'tu-vung' : a === 'doc' || a === 'so' ? 'luyen' : a === 'giao' ? 'cai-dat' : a;
  const page = a === '' ? <Today /> : a === 'lo-trinh' ? <Roadmap /> : a === 'bai' ? <LessonPage id={b} /> : a === 'phat-am' ? <Pronounce tab={b} arg={r[2]} /> : a === 'tu-vung' ? <Vocab /> : a === 'tu' ? <WordPage id={b} /> : a === 'luyen' ? <Practice /> : a === 'nghe-noi' ? <Talk tab={b} arg={r[2]} /> : a === 'thi' ? <ExamHub /> : a === 'tien-bo' ? <Progress /> : a === 'doc' ? (b ? <Reading key={b} id={b} /> : <Library />) : a === 'so' ? <Notebook tab={b} /> : a === 'giao' ? <Assign data={b} from={r[2]} /> : a === 'cach-hoc' ? <Guide tab={b} /> : a === 'cai-dat' ? <SettingsPage /> : <Today />;
  return <div className="app">
    <aside className="side"><Logo /><nav className="nav" aria-label="Trang chính">{NAV.map(([h, l, I]) => <a key={h} href={`#/${h}`} className={on === h ? 'on' : ''} aria-current={on === h ? 'page' : undefined}><I size={24} weight={on === h ? 'fill' : 'duotone'} />{l}</a>)}</nav></aside>
    <div style={{ minWidth: 0 }}>
      <div className="topbar"><Logo /><button className="btn s line" onClick={() => setMore(true)} aria-haspopup="dialog"><List size={20} weight="bold" />Thêm</button></div>
      <main className="main" key={r.join('/')}>{page}</main>
    </div>
    <nav className="tabbar" aria-label="Trang chính">{NAV.slice(0, 5).map(([h, l, I]) => <a key={h} href={`#/${h}`} className={on === h ? 'on' : ''} aria-current={on === h ? 'page' : undefined}><I size={25} weight={on === h ? 'fill' : 'duotone'} />{l === 'Luyện tập' ? 'Luyện' : l}</a>)}</nav>
    {more && <Sheet label="Trang khác" onClose={() => setMore(false)}><nav className="menu" aria-label="Trang khác">{NAV.slice(5).map(([h, l, I]) => <a key={h} href={`#/${h}`} onClick={() => setMore(false)}><I size={26} weight="duotone" className="pri" />{l}</a>)}</nav></Sheet>}
  </div>;
}
