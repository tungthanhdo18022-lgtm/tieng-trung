import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, MagnifyingGlass, ShieldCheck } from '@phosphor-icons/react';
import { FINALS, INITIALS, MINIMAL, TONES, finLabel } from '../content/sounds';
import { LESSONS, WORDS, lookup, type Pair } from '../lib/data';
import { decode, fold, isHan, mark, plain, pyLine, sample, surface, toneOf } from '../lib/text';
import { playSyl, sentUrl, sylUrl, playSent, wordUrl, playWord } from '../lib/audio';
import { acc, useStore } from '../lib/store';
import { soundName, weakSounds } from '../lib/plan';
import { pairSylEx, toneSylEx, type Ex } from '../lib/exercises';
import { Fold, How, Py, SaySent, SayWord, Seg, Sent, Sheet, Speak, ToneCurve } from '../ui/kit';
import { Speaker } from '../ui/Speaker';
import { PairList, SoundCard, SoundLab } from '../ui/StarterBlocks';
import { ExView } from '../ui/ExView';
import { SoundIntro } from './Runner';
import { charsFor } from '../lib/han';
import { TonePairs } from '../ui/TonePairs';
import { go } from '../App';

type Tab = 'noi' | 'thanh' | 'doi' | 'am' | 'van' | 'cap' | 'bang';
const TABS: [Tab, string][] = [['noi', 'Nói và chấm điểm'], ['thanh', 'Thanh điệu'], ['doi', 'Cặp thanh'], ['am', 'Phụ âm đầu'], ['van', 'Vần'], ['cap', 'Cặp dễ nhầm'], ['bang', 'Bảng pinyin']];
export function Pronounce({ tab, arg }: { tab?: string; arg?: string }) {
  const t = (TABS.some((x) => x[0] === tab) ? tab : 'noi') as Tab; const s = useStore((x) => x); const weak = weakSounds(s);
  return <div className="stack l"><div className="stack s"><h1>Phòng luyện phát âm</h1><p className="mute" style={{ maxWidth: '64ch' }}>Nghe mẫu, đọc to, máy chỉ ra bạn sai ở phụ âm, vần hay thanh điệu và cách đặt miệng để sửa.</p></div>
    <Seg v={t} set={(x) => go('phat-am/' + x)} items={TABS} />
    {t === 'noi' && <SpeakLab />}
    {t === 'thanh' && <ToneTab arg={arg} />}
    {t === 'doi' && <TonePairs />}
    {(t === 'am' || t === 'van') && <SoundsTab kind={t === 'am' ? 'i' : 'f'} arg={arg} />}
    {t === 'cap' && <PairsTab />}
    {t === 'bang' && <Chart />}
    {t === 'noi' && <div className="grid2" style={{ alignItems: 'start' }}><section className="card stack s"><h3>Âm bạn cần luyện thêm</h3>{weak.length ? weak.slice(0, 6).map((w) => <a key={w.k} className="row sp sunk" href={`#/hoc/pa~${w.k}`}><span><b>{soundName(w.k)}</b><br /><span className="mute small">đúng khoảng {Math.round(w.a * 100)}% các lần gần đây</span></span><ArrowRight size={20} weight="bold" className="jade" /></a>) : <p className="mute">Chưa đủ dữ liệu. Hãy đọc khoảng 10 từ, web sẽ tìm ra âm bạn hay sai.</p>}</section>
      <section className="card stack s"><h3>Để máy chấm đúng nhất</h3><How items={['Ngồi chỗ yên tĩnh, miệng cách micro khoảng một gang tay.', 'Đọc rõ và chậm hơn bình thường một chút, không ngập ngừng.', 'Đeo tai nghe khi nghe mẫu để tiếng loa không lọt vào micro.']} /><p className="row top mute"><ShieldCheck size={24} weight="duotone" className="jade" /><span>Giọng bạn được chấm ngay trên máy, không gửi đi đâu cả. Đây là máy chấm tự động nên đôi khi sẽ chấm nhầm: thấy vô lý thì hãy tin tai mình và so với bản mẫu.</span></p></section></div>}
  </div>;
}
type Item = { zh: string; vi: string; syls: string[]; chars: string[]; url: string; word?: (typeof WORDS)[number] };
const fromSent = ([z, vi]: Pair): Item => { const k = decode(z); return { zh: z, vi, syls: surface(k).flat(), chars: k.flatMap((t) => (t.p.length ? charsFor(t.t, t.p.length) : [])), url: sentUrl(z) }; };
function SpeakLab() {
  const [kind, setKind] = useState<'w' | 's' | 'q'>('w'); const [lv, setLv] = useState(1); const [i, setI] = useState(0); const [q, setQ] = useState('');
  const cards = useStore((x) => x.cards);
  const list = useMemo<Item[]>(() => {
    if (kind === 'w') { const ws = WORDS.filter((w) => w.lv === lv && w.p.split('.').length <= 4); const mine = ws.filter((w) => cards[w.id]); return sample(mine.length > 10 ? mine : ws, 60).map((w) => { const p = w.p.split('.'); return { zh: w.zh, vi: w.vi, syls: surface([{ t: w.zh, p }]).flat(), chars: charsFor(w.zh, p.length), url: wordUrl(w.zh, p), word: w }; }); }
    const S = lv === 3 ? WORDS.filter((w) => w.lv === 3).map((w) => [w.ex, w.ev] as Pair) : LESSONS.filter((l) => l.lv === lv).flatMap((l) => l.grammar.flatMap((g) => g.ex)); return sample(S.filter(([z]) => { const n = surface(decode(z)).flat().length; return n >= 3 && n <= 12; }), 60).map(fromSent);
  }, [kind, lv]); // eslint-disable-line
  useEffect(() => setI(0), [kind, lv]);
  const found = useMemo(() => { const f = fold(q.trim()); if (!f) return []; return WORDS.filter((w) => w.zh.includes(q.trim()) || fold(w.p.replace(/[\d.]/g, '')).startsWith(f.replace(/\s/g, '')) || fold(w.vi).includes(f)).slice(0, 6); }, [q]);
  const [pick, setPick] = useState<(typeof WORDS)[number] | null>(null); const pw = pick; const p = pw?.p.split('.') || [];
  const it: Item | undefined = kind === 'q' ? (pw ? { zh: pw.zh, vi: pw.vi, syls: surface([{ t: pw.zh, p }]).flat(), chars: charsFor(pw.zh, p.length), url: wordUrl(pw.zh, p), word: pw } : undefined) : list[i % Math.max(1, list.length)];
  return <section className="card stack" style={{ gap: 22 }}>
    <div className="row w sp"><Seg v={kind} set={(k) => { setKind(k); setPick(null); }} items={[['w', 'Từ'], ['s', 'Cả câu'], ['q', 'Chọn từ khác']]} />{kind !== 'q' && <Seg v={lv} set={setLv} items={[[1, 'HSK 1'], [2, 'HSK 2'], [3, 'HSK 3']]} />}</div>
    {kind === 'q' && <div className="stack s"><label className="row"><MagnifyingGlass size={22} className="mute" /><input className="field" placeholder="Gõ chữ Hán, pinyin hoặc tiếng Việt" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm từ để luyện" /></label><div className="chipz">{found.map((w) => <button key={w.id} className="chip" onClick={() => setPick(w)}><Py p={w.p.split('.')} cls="py" /><span className="zh">{w.zh}</span></button>)}</div></div>}
    {it && <><div className="c stack s" style={{ justifyItems: 'center' }}>{it.word ? <><p className="zh" style={{ fontSize: 'clamp(56px,15vw,84px)', lineHeight: 1.12 }}>{it.zh}</p><Py p={it.word.p.split('.')} /></> : <Sent s={it.zh} size={3} center py />}<p className="mute" style={{ fontSize: 20 }}>{it.vi}</p>
      <div className="row w" style={{ justifyContent: 'center' }}>{it.word ? <SayWord w={it.word} fill /> : <SaySent s={it.zh} />}<Speak slow onPlay={() => (it.word ? playWord(it.zh, it.word.p.split('.'), it.word.lv, 0.65) : playSent(it.zh, undefined, 0.7))} />{it.syls.length <= 5 && it.syls.map((x, j) => <ToneCurve key={j} t={toneOf(x)} w={46} />)}</div></div>
      <Speaker key={it.zh} syls={it.syls} chars={it.chars} refUrl={it.url} />{kind !== 'q' && <button className="btn line" style={{ justifySelf: 'center' }} onClick={() => setI(i + 1)}>{kind === 'w' ? 'Từ khác' : 'Câu khác'}<ArrowRight size={20} weight="bold" /></button>}</>}
  </section>;
}
function Drill({ make, title }: { make: () => Ex; title: string }) {
  const [e, set] = useState<Ex | null>(null); const [n, setN] = useState<[number, number]>([0, 0]); const next = (ok: boolean) => { setN([n[0] + (ok ? 1 : 0), n[1] + 1]); set(make()); };
  if (!e) return <button className="btn p" onClick={() => { setN([0, 0]); set(make()); }}>{title}</button>;
  return <div className="runner"><header className="run-top"><button className="btn s" onClick={() => set(null)}>Dừng</button><p className="grow c b">Đúng {n[0]}/{n[1]}</p></header><ExView key={n[1]} e={e} onNext={next} /></div>;
}
const TONE_BASES = ['ma', 'ba', 'yi', 'shu', 'tang', 'guo', 'qing', 'xi', 'fei', 'mai', 'hao', 'da', 'zhi', 'wen', 'yan', 'yu'];
function ToneTab({ arg }: { arg?: string }) {
  const [syl, set] = useState<number | null>(null); const sound = useStore((x) => x.sound); const base = 'ma';
  useEffect(() => { if (arg) document.getElementById('t' + arg)?.scrollIntoView({ block: 'center' }); }, [arg]);
  return <div className="stack"><div className="row w"><Drill title="Luyện tai: nghe và chọn thanh" make={() => toneSylEx(sample(TONE_BASES, 1)[0] + (1 + Math.floor(Math.random() * 4)))} /></div>
    <div className="grid2">{TONES.map((t) => { const a = acc(sound['t:' + t.id]); return <section key={t.id} id={'t' + t.id} className="card stack s"><div className="row"><ToneCurve t={t.id} w={84} /><div className="grow"><h3>{t.name}</h3><p className={`b t${t.id}`} style={{ fontSize: 24 }}>{mark(t.ex)}</p></div><Speak fill onPlay={() => playSyl(t.ex)} /></div><p>{t.like}</p><p><b>Cách đọc:</b> {t.how}</p><p><b className="red">Dễ sai:</b> {t.err}</p>{a != null && <p className="mute">Bạn đang đúng khoảng {Math.round(a * 100)}%.</p>}<div className="row w">{t.id < 5 && <button className="btn s p" onClick={() => set(t.id)}>Thử nói</button>}<a className="btn s" href={`#/hoc/pa~t:${t.id}`}>Bài luyện 10 câu</a></div></section>; })}</div>
    <Sandhi />
    {syl && <Sheet onClose={() => set(null)}><div className="stack"><h2>{TONES[syl - 1].name}</h2><p>{TONES[syl - 1].how}</p><Speaker syls={[base + syl]} refUrl={sylUrl(base + syl)} /></div></Sheet>}</div>;
}
const RULES: { t: string; p: string; ex: [string, string, string][] }[] = [
  { t: 'Hai thanh 3 đứng cạnh nhau', p: 'Chữ trước đọc thành thanh 2, chữ sau giữ nguyên. Trên giấy vẫn viết hai dấu thanh 3.', ex: [['你好', 'ni3.hao3', 'đọc: ní hǎo'], ['很好', 'hen3.hao3', 'đọc: hén hǎo'], ['可以', 'ke3.yi3', 'đọc: ké yǐ']] },
  { t: 'Chữ 不 (bù)', p: 'Đứng trước thanh 4 thì đọc thành thanh 2: bú. Các trường hợp khác vẫn là bù.', ex: [['不是', 'bu2.shi4', 'không phải'], ['不去', 'bu2.qu4', 'không đi'], ['不好', 'bu4.hao3', 'không tốt']] },
  { t: 'Chữ 一 (yī)', p: 'Trước thanh 4 đọc yí. Trước thanh 1, 2, 3 đọc yì. Khi đếm số hoặc đứng một mình thì giữ yī.', ex: [['一个', 'yi2.ge4', 'một cái'], ['一天', 'yi4.tian1', 'một ngày'], ['一起', 'yi4.qi3', 'cùng nhau']] },
];
function Sandhi() { return <section className="card stack"><h2>Ba quy tắc biến điệu phải nhớ</h2>{RULES.map((r) => <div key={r.t} className="stack s"><h3>{r.t}</h3><p>{r.p}</p><div className="chipz">{r.ex.map(([z, p, v]) => <button key={z} className="sunk row" onClick={() => playWord(z, p.split('.'), 1)}><span className="zh" style={{ fontSize: 30 }}>{z}</span><span><Py p={p.split('.')} cls="b" /><br /><span className="mute small">{v}</span></span></button>)}</div></div>)}</section>; }
const GRP_I: [string, string[], string][] = [['Môi', ['b', 'p', 'm', 'f'], 'Hai môi, hoặc răng chạm môi'], ['Đầu lưỡi chạm lợi trên', ['d', 't', 'n', 'l'], ''], ['Cuống lưỡi', ['g', 'k', 'h'], ''], ['Mặt lưỡi, môi cười', ['j', 'q', 'x'], 'Đầu lưỡi tì sau răng dưới, môi kéo sang hai bên'], ['Cong lưỡi', ['zh', 'ch', 'sh', 'r'], 'Đầu lưỡi cong lên vòm trên'], ['Đầu lưỡi thẳng', ['z', 'c', 's'], 'Đầu lưỡi sau răng trên, không cong']];
const GRP_F: [string, string[], string][] = [['Vần đơn', ['a', 'o', 'e', 'i', 'u', 'v', 'er', 'ii', 'iii'], ''], ['Vần kép', ['ai', 'ei', 'ao', 'ou', 'ia', 'ie', 'ua', 'uo', 've', 'iao', 'iou', 'uai', 'uei'], ''], ['Đuôi -n', ['an', 'en', 'ian', 'in', 'uan', 'uen', 'van', 'vn'], 'Đầu lưỡi chạm lợi trên khi kết thúc'], ['Đuôi -ng', ['ang', 'eng', 'ong', 'iang', 'ing', 'iong', 'uang', 'ueng'], 'Gốc lưỡi nâng lên, miệng vẫn mở']];
function SoundsTab({ kind, arg }: { kind: 'i' | 'f'; arg?: string }) {
  const all = kind === 'i' ? INITIALS : FINALS; const G = kind === 'i' ? GRP_I : GRP_F; const seen = new Set(G.flatMap((g) => g[1])); const rest = all.filter((x) => !seen.has(x.id)); const one = all.find((x) => x.id === arg);
  return <div className="stack l">{one && <section className="card"><SoundLab key={one.id} s={one} kind={kind} start={one.ex[0]} /></section>}{G.map(([t, ids, d]) => { const L = ids.map((i) => all.find((x) => x.id === i)).filter(Boolean) as typeof all; return L.length ? <section key={t} className="stack s"><h2>{t}</h2>{d && <p className="mute">{d}</p>}<div className="grid2" style={{ gap: 12 }}>{L.map((s) => <div key={s.id} className="card" style={{ padding: 6 }}><SoundCard s={s} kind={kind} /></div>)}</div></section> : null; })}{rest.length > 0 && <div className="grid2">{rest.map((s) => <SoundCard key={s.id} s={s} kind={kind} />)}</div>}</div>;
}
function PairsTab() { return <div className="stack"><div><Drill title="Luyện tai: nghe và chọn âm đúng" make={() => pairSylEx(sample(sample(MINIMAL, 1)[0].pairs, 1)[0])} /></div><PairList ids={MINIMAL.map((m) => m.id)} /></div>; }
/* bảng pinyin: sinh theo chính tả pinyin */
const ROW = ['', ...INITIALS.map((x) => x.id)];
const COLS = ['a', 'o', 'e', 'ai', 'ei', 'ao', 'ou', 'an', 'en', 'ang', 'eng', 'ong', 'i', 'ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing', 'iong', 'u', 'ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang', 'ü', 'üe', 'üan', 'ün'];
const VALID = 'a o e ai ei ao ou an en ang eng|b:a o ai ei ao an en ang eng i ie iao ian in ing u|p:a o ai ei ao ou an en ang eng i ie iao ian in ing u|m:a o e ai ei ao ou an en ang eng i ie iao iu ian in ing u|f:a o ei ou an en ang eng u|d:a e ai ei ao ou an ang eng ong i ie iao iu ian ing u uo ui uan un|t:a e ai ao ou an ang eng ong i ie iao ian ing u uo ui uan un|n:a e ai ei ao an en ang eng ong i ie iao iu ian in iang ing u uo uan ü üe|l:a e ai ei ao ou an ang eng ong i ia ie iao iu ian in iang ing u uo uan un ü üe|g:a e ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang|k:a e ai ao ou an en ang eng ong u ua uo uai ui uan un uang|h:a e ai ei ao ou an en ang eng ong u ua uo uai ui uan un uang|j:i ia ie iao iu ian in iang ing iong ü üe üan ün|q:i ia ie iao iu ian in iang ing iong ü üe üan ün|x:i ia ie iao iu ian in iang ing iong ü üe üan ün|zh:a e ai ei ao ou an en ang eng ong i u ua uo uai ui uan un uang|ch:a e ai ao ou an en ang eng ong i u uo uai ui uan un uang|sh:a e ai ei ao ou an en ang eng i u ua uo uai ui uan un uang|r:e ao ou an en ang eng ong i u uo ui uan un|z:a e ai ei ao ou an en ang eng ong i u uo ui uan un|c:a e ai ao ou an en ang eng ong i u uo ui uan un|s:a e ai ao ou an en ang eng ong i u uo ui uan un';
const ZERO: Record<string, string> = { a: 'a', o: 'o', e: 'e', ai: 'ai', ei: 'ei', ao: 'ao', ou: 'ou', an: 'an', en: 'en', ang: 'ang', i: 'yi', ia: 'ya', ie: 'ye', iao: 'yao', iu: 'you', ian: 'yan', in: 'yin', iang: 'yang', ing: 'ying', iong: 'yong', u: 'wu', ua: 'wa', uo: 'wo', uai: 'wai', ui: 'wei', uan: 'wan', un: 'wen', uang: 'wang', eng: 'weng', ü: 'yu', üe: 'yue', üan: 'yuan', ün: 'yun' };
const OK = new Map(VALID.split('|').slice(1).map((r) => { const [a, b] = r.split(':'); return [a, new Set(b.split(' '))]; }));
const cellSyl = (r: string, c: string) => (r === '' ? ZERO[c] || '' : OK.get(r)?.has(c) ? r + ('jqx'.includes(r) ? c.replace('ü', 'u') : c.replace('ü', 'v')) : '');
function Chart() {
  const [s, set] = useState<string | null>(null); const [t, setT] = useState(1);
  return <div className="stack"><p className="mute">Hàng dọc là phụ âm đầu, hàng ngang là vần. Bấm một ô để nghe cả bốn thanh và luyện nói.</p><div className="chart"><table><thead><tr><th aria-label="Phụ âm" />{COLS.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{ROW.map((r) => <tr key={r}><th scope="row">{r || '∅'}</th>{COLS.map((c) => { const x = cellSyl(r, c); return <td key={c}>{x && <button onClick={() => { set(x); setT(1); playSyl(x + 1); }}>{x.replace('v', 'ü')}</button>}</td>; })}</tr>)}</tbody></table></div>
    {s && <Sheet onClose={() => set(null)}><div className="stack"><h2>{s.replace('v', 'ü')}</h2><div className="opts two">{[1, 2, 3, 4].map((k) => <button key={k} className={`opt${t === k ? ' sel' : ''}`} onClick={() => { setT(k); playSyl(s + k); }}><ToneCurve t={k} w={40} /><Py p={[s + k]} cls="b" /></button>)}</div><p className="mute small">Một số âm không có đủ bốn thanh trong tiếng Trung thật, nhưng vẫn nên tập để quen tai.</p><Speaker syls={[s + t]} refUrl={sylUrl(s + t)} /></div></Sheet>}</div>;
}
export { SoundIntro, finLabel, isHan, plain, pyLine, lookup, Fold };
