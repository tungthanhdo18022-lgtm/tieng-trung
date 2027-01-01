import { FREE, LAB, LESSONS, PACKS, SCENES } from './data';
import { STARTER } from '../content/starter';
import { dueCards, wordIds } from './srs';
import { acc, addDays, dayStr, diffDays, getState, parseDay, update, type PlanTask, type State } from './store';
import { finLabel } from '../content/sounds';
/** Lộ trình: mọi bài học được chia thành các "chặng" 8–15 phút, xếp vào từng ngày theo quỹ thời gian của người học. */
export type UnitKind = 'learn' | 'drill' | 'w1' | 'w2' | 'd' | 'g' | 'c' | 'x' | 't' | 'v' | 's' | 'k' | 'mock';
export type Unit = { id: string; lesson: string; kind: UnitKind; mins: number; title: string; lessonTitle: string; stage: number; how: string[] };
const K: Record<string, { t: string; m: number; how: string[] }> = {
  w1: { t: 'Từ mới, phần 1', m: 11, how: ['Đọc phần giải thích nhóm từ để biết khi nào dùng từ nào.', 'Với mỗi từ: nghe 2 lần, đọc to 2 lần, rồi đọc cả câu ví dụ.', 'Làm bài kiểm tra ngắn ngay sau đó. Sai từ nào, web sẽ cho gặp lại từ đó.'] },
  w2: { t: 'Từ mới, phần 2', m: 11, how: ['Nhẩm lại 10 từ của phần 1 trong 30 giây.', 'Học tiếp như phần 1: nghe, đọc to, đặt vào câu.', 'Che nghĩa tiếng Việt, nhìn chữ Hán và tự nói nghĩa.'] },
  d: { t: 'Hội thoại', m: 9, how: ['Nghe cả đoạn một lần khi CHƯA nhìn chữ, đoán xem họ nói gì.', 'Bấm từng câu, nghe rồi nhại lại đúng ngữ điệu.', 'Chọn một vai, thu giọng và nói cùng web.'] },
  g: { t: 'Ngữ pháp', m: 14, how: ['Đọc công thức ghép câu: ai đứng trước, cái gì đứng sau.', 'So sánh ba dạng: khẳng định, phủ định, câu hỏi.', 'Làm bài ghép câu ngay dưới mỗi điểm ngữ pháp. Đọc to câu vừa ghép.'] },
  c: { t: 'Tập viết chữ', m: 8, how: ['Xem nét chạy một lần, đếm số nét.', 'Viết theo nét mờ, rồi viết lại khi không có nét mờ.', 'Vừa viết vừa đọc to âm của chữ.'] },
  x: { t: 'Luyện tập tổng hợp', m: 11, how: ['Làm liền một mạch, không tra lại bài.', 'Câu sai sẽ quay lại ở cuối. Đọc kỹ lời giải thích trước khi bấm tiếp.'] },
  v: { t: 'Tự nói, tự viết', m: 7, how: ['Đọc tình huống, tự nghĩ câu trả lời trong đầu trước.', 'Gõ hoặc nói ra câu của bạn. Bí thì mới mở gợi ý.', 'So với câu mẫu. Nói khác mẫu mà đủ ý vẫn là đúng.'] },
  s: { t: 'Đóng vai', m: 4, how: ['Nghe người kia nói trước, chưa nhìn chữ.', 'Trả lời bằng câu của bạn, không cần giống mẫu.', 'Xong thì đổi vai để hỏi lại.'] },
  k: { t: 'Kiểm tra cụm bài', m: 9, how: ['Câu hỏi trộn từ nhiều bài, có cả câu bạn chưa gặp.', 'Kết quả báo riêng từng kỹ năng. Yếu phần nào thì ôn lại đúng phần đó.'] },
  t: { t: 'Kiểm tra cuối bài', m: 8, how: ['Làm như thi thật: không gợi ý.', 'Từ 80% trở lên là qua bài. Dưới 80% thì làm lại phần Luyện tập trước.'] },
};
export let UNITS: Unit[] = [];
export const UNIT = new Map<string, Unit>();
export function buildUnits() {
  UNITS = [];
  for (const s of STARTER) {
    UNITS.push({ id: `${s.id}:learn`, lesson: s.id, kind: 'learn', mins: Math.round(s.mins * 0.6), title: 'Học bài', lessonTitle: s.title, stage: 0, how: ['Đọc từng mục, bấm nghe ít nhất hai lần rồi nhại theo.', 'Chỗ nào có chữ "Thử nói", hãy thu giọng để máy chấm.'] });
    UNITS.push({ id: `${s.id}:drill`, lesson: s.id, kind: 'drill', mins: Math.round(s.mins * 0.4), title: 'Luyện tai và kiểm tra', lessonTitle: s.title, stage: 0, how: ['Đeo tai nghe. Nghe rồi chọn âm đúng.', 'Nhầm cặp nào thì đọc to cả hai âm của cặp đó ba lần.'] });
  }
  for (const L of LESSONS) {
    for (const k of ['w1', 'w2', 'd', 'g', 'c', 'x', 'v', 's', 't'] as const) { const sc = SCENES.filter((x) => x.l === L.id); if (k === 's' && !sc.length) continue; UNITS.push({ id: `${L.id}:${k}`, lesson: L.id, kind: k, mins: k === 's' ? 1 + sc.length * 3 : K[k].m, title: K[k].t, lessonTitle: L.title, stage: L.lv, how: K[k].how }); }
    if ((L.lv === 1 && (L.no === 5 || L.no === 10)) || (L.lv === 2 && L.no === 5)) UNITS.push({ id: `cum${L.lv}-${L.no}`, lesson: L.id, kind: 'k', mins: K.k.m, title: `Kiểm tra cụm bài ${L.no - 4}–${L.no}`, lessonTitle: `HSK ${L.lv}`, stage: L.lv, how: K.k.how });
    if ((L.lv === 1 && L.no === 15) || (L.lv === 2 && L.no === 10)) for (const n of [1, 2]) UNITS.push({ id: `mock${L.lv}-${n}`, lesson: L.id, kind: 'mock', mins: L.lv === 1 ? 35 : 50, title: `Thi thử HSK ${L.lv}, đề ${n}`, lessonTitle: 'Thi thử', stage: L.lv, how: ['Ngồi chỗ yên tĩnh, đặt điện thoại im lặng.', 'Làm một mạch theo đồng hồ, không tra từ.', 'Xong thì xem lại từng câu sai: đó là danh sách cần ôn.'] });
  }
  for (const P of PACKS) for (const k of ['w1', 'w2', 'x'] as const) UNITS.push({ id: `${P.id}:${k}`, lesson: P.id, kind: k, mins: k === 'x' ? 11 : 13, title: K[k].t, lessonTitle: P.title, stage: 3, how: K[k].how });
  UNIT.clear(); UNITS.forEach((u) => UNIT.set(u.id, u));
}
export const lessonIds = () => [...STARTER.map((s) => s.id), ...LESSONS.map((l) => l.id), ...PACKS.map((p) => p.id)];
export function lessonTitle(id: string) { return STARTER.find((s) => s.id === id)?.title || LESSONS.find((l) => l.id === id)?.title || PACKS.find((p) => p.id === id)?.title || ''; }
export const lessonLabel = (id: string) => (id.startsWith('p0') ? `Nhập môn, bài ${+id.slice(3)}` : id.startsWith('h3') ? `HSK 3, chủ đề ${+id.slice(3)}` : `HSK ${id[1]}, bài ${+id.slice(3)}`);
const startStage = (s: State) => ({ zero: 0, pinyin: 1, h1: 2, h2: 3 })[s.profile.start];
export const isDone = (s: State, u: Unit) => !!s.units[u.id];
/** các chặng còn phải học, theo thứ tự, trong phạm vi mục tiêu */
export function remaining(s: State, upTo: number = s.profile.target): Unit[] {
  const st = startStage(s); return UNITS.filter((u) => u.stage >= st && u.stage <= upTo && !isDone(s, u));
}
export const nextUnit = (s: State) => remaining(s, 3)[0];
export function lessonProgress(s: State, id: string) { const u = UNITS.filter((x) => x.lesson === id && x.kind !== 'mock' && x.kind !== 'k'); return u.length ? u.filter((x) => isDone(s, x)).length / u.length : 0; }

const SKILL_VI: Record<string, string> = { listen: 'nghe', read: 'đọc hiểu', tone: 'thanh điệu', type: 'gõ pinyin', order: 'sắp xếp câu', cloze: 'điền từ', write: 'viết chữ', speak: 'phát âm', recall: 'nhớ chữ Hán', free: 'tự trả lời', dict: 'nghe chép', alike: 'phân biệt chữ giống nhau' };
export const skillVi = (k: string) => SKILL_VI[k] || k;
export function weakSkills(s: State) { return Object.entries(s.skill).map(([k, v]) => ({ k, a: acc(v)!, n: v[1] })).filter((x) => x.n >= 6 && x.a < 0.78).sort((a, b) => a.a - b.a); }
export function weakSounds(s: State) { return Object.entries(s.sound).map(([k, v]) => ({ k, a: acc(v)!, n: v[1] })).filter((x) => x.n >= 2 && x.a < 0.75).sort((a, b) => a.a - b.a); }
export const soundName = (k: string) => { const [a, b] = k.split(':'); return a === 't' ? (b === '5' ? 'thanh nhẹ' : `thanh ${b}`) : a === 'i' ? `âm ${b}` : `vần ${finLabel(b)}`; };

/** số ngày từ lần học gần nhất (0 nếu chưa học ngày nào) */
export function daysAway(s: State) { const d = Object.keys(s.log).filter((k) => k < dayStr() && (s.log[k].n > 0 || s.log[k].units.length)).sort().at(-1); return d ? diffDays(d, dayStr()) : 0; }
export const minsToday = (s: State) => (s.todayMins?.day === dayStr() ? s.todayMins.mins : s.profile.mins);
/** các câu/nhiệm vụ đến hẹn kiểm tra lại */
export const againDue = (s: State) => s.again.filter((x) => x.due <= dayStr() && (FREE.some((f) => f.id === x.id) || SCENES.some((c) => c.id === x.id) || LAB.some((c) => c.id === x.id)));
/** Lập kế hoạch cho hôm nay. Mỗi việc đều kèm lý do để người học hiểu vì sao phải làm. */
export function makePlan(s: State): NonNullable<State['plan']> {
  const day = dayStr(), B = minsToday(s), tasks: PlanTask[] = []; let left = B; const q = s.profile.quiet;
  const due = dueCards(s).length, away = daysAway(s), short = B <= 10; const wd = parseDay(day).getDay();
  const studied = Object.keys(s.units).length; const back = away >= 4 && studied > 2;
  if (back) { tasks.push({ id: 'back', kind: 'back', mins: 2, why: `Bạn nghỉ ${away} ngày. Ba câu này cho biết phần nào còn nhớ, để không phải ôn lại tất cả.` }); left -= 2; }
  const revNeed = Math.ceil((due * 9) / 60); const cap = Math.round(B * (back ? 0.35 : 0.45)); const revMin = due ? Math.max(short ? 2 : 3, Math.min(revNeed, cap)) : 0;
  if (revMin) { const n = Math.min(due, Math.max(6, Math.round((revMin * 60) / 9))); tasks.push({ id: 'rev', kind: 'review', mins: revMin, n, why: n < due ? `Có ${due} từ sắp quên. Hôm nay ôn ${n} từ yếu nhất, phần còn lại chia cho các ngày sau.` : 'Đây là những từ bạn sắp quên. Ôn đúng lúc này thì nhớ được lâu nhất.' }); left -= revMin; }
  const ag = againDue(s).length; if (ag) { const n = Math.min(ag, short ? 1 : 3); tasks.push({ id: 'again', kind: 'again', mins: n * 2, n, why: 'Bạn từng trả lời được các tình huống này. Hôm nay đổi chi tiết để xem bạn có thật sự nhớ.' }); left -= n * 2; }
  for (const g of s.given.filter((x) => !s.units[x.unit] && UNIT.has(x.unit)).slice(0, 2)) { const u = UNIT.get(g.unit)!; tasks.push({ id: u.id, kind: u.kind === 'mock' ? 'mock' : 'unit', unit: u.id, mins: u.mins, from: g.from, why: `${g.from || 'Giáo viên'} giao cho bạn.` }); left -= u.mins; }
  if (studied >= 2 && B >= 20 && !q) { const w = weakSounds(s)[0]; tasks.push({ id: 'warm', kind: 'warm', mins: 4, focus: w?.k, why: w ? `Gần đây bạn đúng ${soundName(w.k)} khoảng ${Math.round(w.a * 100)}% số lần.` : 'Khởi động miệng 4 phút giúp cả buổi đọc rõ hơn.' }); left -= 4; }
  const sd = Object.keys(s.log).filter((d) => s.log[d].n > 0 && d !== day).length;
  const weak = weakSkills(s).filter((x) => !(q && x.k === 'speak'))[0]; const wantWeak = weak && sd > 0 && (sd % 3 === 2 || weak.a < 0.6);
  if (wantWeak && B >= 20) { tasks.push({ id: 'weak', kind: 'weak', mins: 6, focus: weak.k, why: `Phần ${skillVi(weak.k)} bạn mới đúng khoảng ${Math.round(weak.a * 100)}% trong các lần gần đây.` }); left -= 6; }
  const heavy = revNeed > B * 0.9 && !back; // quá nhiều thẻ dồn lại thì hôm nay chỉ ôn
  if (!heavy) { let first = !tasks.some((t) => t.from); const have = new Set(tasks.map((t) => t.unit)); for (const u of remaining(s, 3)) { if (have.has(u.id)) continue; if (!first && u.mins > left + 3) break; if (left < 2 && tasks.length) break;
    tasks.push({ id: u.id, kind: u.kind === 'mock' ? 'mock' : 'unit', unit: u.id, mins: u.mins > left + 3 ? Math.max(3, left) : u.mins, why: u.mins > left + 3 ? 'Học được đến đâu hay đến đó. Bấm thoát, lần sau web mở đúng chỗ đang dở.' : UNIT_WHY[u.kind] || 'Đây là chặng tiếp theo trong lộ trình.' }); left -= u.mins; first = false; if (left < 5) break; } }
  return { day, tasks, light: heavy || !s.profile.days.includes(wd), note: back ? `Chào mừng bạn quay lại sau ${away} ngày. Hôm nay học nhẹ, các bài đã qua vẫn giữ nguyên.` : undefined };
}
const UNIT_WHY: Partial<Record<UnitKind, string>> = { learn: 'Nghe và đọc đúng từ đầu thì sau này không phải sửa.', drill: 'Tai phân biệt được thì miệng mới đọc đúng được.', w1: 'Có từ rồi mới ghép được câu. Các từ này dùng ngay trong hội thoại sắp tới.', w2: 'Học nốt số từ còn lại để đọc được cả đoạn hội thoại.', d: 'Bạn đã có đủ từ. Giờ nghe chúng trong lời nói thật.', g: 'Hiểu cách ghép câu để tự nói câu mới, không chỉ học thuộc.', c: 'Viết tay vài chữ giúp nhớ mặt chữ lâu hơn hẳn.', x: 'Trộn tất cả lại để não phải tự chọn cách dùng.', v: 'Đây là lúc bạn tự tạo câu, giống như khi nói chuyện thật.', s: 'Nhiệm vụ này nằm trong đề cương HSK 1.', k: 'Kiểm tra lại các bài đã qua khi chúng bị trộn vào nhau.', t: 'Biết chắc mình đã nắm bài rồi mới sang bài mới.', mock: 'Bạn đã học hết phần này. Thử sức với cấu trúc đề thật.' };
export function ensurePlan() { const s = getState(); if (!s.profile.done) return; if (!s.plan || s.plan.day !== dayStr()) update((x) => { x.plan = makePlan(x); }); }
export const replan = () => update((s) => { const done = s.plan?.day === dayStr() ? s.plan.tasks.filter((t) => t.done) : []; const p = makePlan(s); s.plan = { ...p, tasks: [...done, ...p.tasks.filter((t) => !done.some((d) => d.id === t.id))] }; });
/** thêm một chặng nữa khi còn sức học tiếp */
export function addMore() { update((s) => { if (!s.plan) return; const have = new Set(s.plan.tasks.map((t) => t.unit)); const u = remaining(s, 3).find((x) => !have.has(x.id)); if (u) s.plan = { ...s.plan, tasks: [...s.plan.tasks, { id: u.id, kind: u.kind === 'mock' ? 'mock' : 'unit', unit: u.id, mins: u.mins, why: 'Bạn chọn học thêm.' }] }; }); }
export const setToday = (mins: number) => { update((s) => { s.todayMins = { day: dayStr(), mins }; }); update((s) => { const done = s.plan?.day === dayStr() ? s.plan.tasks.filter((t) => t.done) : []; const p = makePlan(s); s.plan = { ...p, tasks: [...done, ...p.tasks.filter((t) => !done.some((d) => d.id === t.id))] }; }); };

export type DayPlan = { day: string; units: Unit[]; rev: number; mins: number };
/** Mô phỏng lịch học từ ngày mai (hoặc hôm nay nếu chưa có kế hoạch) tới khi xong mục tiêu */
export function simulate(s: State, mins = s.profile.mins, upTo: number = s.profile.target): { days: DayPlan[]; end: string } {
  const planned = new Set(s.plan?.day === dayStr() ? s.plan.tasks.map((t) => t.unit) : []);
  const q = remaining(s, upTo).filter((u) => !planned.has(u.id)); const days: DayPlan[] = []; let d = s.plan?.day === dayStr() ? addDays(dayStr(), 1) : dayStr();
  let known = wordIds(s).length; let guard = 0;
  while (q.length && guard++ < 1500) {
    if (s.profile.days.includes(parseDay(d).getDay()) || !s.profile.days.length) {
      const rev = Math.min(Math.round(mins * 0.4), known ? Math.max(3, Math.round((Math.min(known, 260) * 0.13 * 9) / 60) + 1) : 0); let left = mins - rev - (known && mins >= 20 ? 4 : 0); const units: Unit[] = [];
      while (q.length && (!units.length || q[0].mins <= left + 3)) { const u = q.shift()!; units.push(u); left -= u.mins; if (u.kind === 'w1' || u.kind === 'w2') known += u.stage === 3 ? 12 : 10; if (left < 5) break; }
      days.push({ day: d, units, rev, mins: rev + units.reduce((a, u) => a + u.mins, 0) + (known && mins >= 20 ? 4 : 0) });
    }
    d = addDays(d, 1);
  }
  return { days, end: days.at(-1)?.day || dayStr() };
}
/** cần bao nhiêu phút mỗi ngày để kịp ngày thi (chừa 5 ngày ôn cuối) */
export function minsForDate(s: State, date: string): number | null {
  for (const m of [15, 20, 25, 30, 40, 45, 60, 75, 90, 120]) if (diffDays(simulate(s, m).end, date) >= 5) return m; return null;
}
export const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
export const WDL = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
export const fmtDay = (d: string, long = false) => { const x = parseDay(d); return `${(long ? WDL : WD)[x.getDay()]}, ${x.getDate()}/${x.getMonth() + 1}`; };
