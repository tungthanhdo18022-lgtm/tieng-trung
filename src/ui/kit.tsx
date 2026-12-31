import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { CaretDown, SpeakerHigh, SpeakerLow, X } from '@phosphor-icons/react';
import HanziWriter from 'hanzi-writer';
import { BASE, lookup, nameOf, LV_NAME, type Word } from '../lib/data';
import { decode, mark, markWord, plain, toneOf } from '../lib/text';
import { playSent, playSyl, playWord } from '../lib/audio';
import { useStore } from '../lib/store';
import { levelOf } from '../lib/srs';

export const TONE_PATH: Record<number, string> = { 1: 'M6 10H54', 2: 'M6 32C22 30 40 22 54 8', 3: 'M6 24C16 38 28 40 34 36S48 22 54 18', 4: 'M6 8C20 14 40 28 54 40', 5: 'M27 24h6' };
export function ToneCurve({ t, w = 60, sw = 4.5, style }: { t: number; w?: number; sw?: number; style?: CSSProperties }) {
  return <svg className={`t${t}`} width={w} height={w * 0.8} viewBox="0 0 60 48" aria-hidden="true" style={style}><path d={TONE_PATH[t]} fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
export const Py = ({ p, cls = 'pyb' }: { p: string[]; cls?: string }) => <span className={cls} lang="zh-Latn">{p.map((s, i) => <span key={i} className={`t${toneOf(s)}`}>{i > 0 && /^[aoe]/i.test(s) ? "'" : ''}{mark(s)}</span>)}</span>;

export function Speak({ onPlay, slow, fill, label = 'Nghe' }: { onPlay: () => Promise<unknown> | void; slow?: boolean; fill?: boolean; label?: string }) {
  const [on, set] = useState(false); const live = useRef(true); useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);
  return <button type="button" className={`ib${fill ? ' fill' : ''}${on ? ' on' : ''}`} aria-label={slow ? 'Nghe chậm' : label} title={slow ? 'Nghe chậm' : label} onClick={async (e) => { e.stopPropagation(); set(true); await onPlay(); if (live.current) set(false); }}>{slow ? <SpeakerLow size={24} weight="duotone" /> : <SpeakerHigh size={24} weight="duotone" />}</button>;
}
export const SaySent = ({ s, role }: { s: string; role?: string }) => <Speak onPlay={() => playSent(s, role)} />;
export const SayWord = ({ w, fill }: { w: { zh: string; p: string; lv: number }; fill?: boolean }) => <Speak fill={fill} onPlay={() => playWord(w.zh, w.p.split('.'), w.lv)} />;
export const SaySyl = ({ s, fill }: { s: string; fill?: boolean }) => <Speak fill={fill} onPlay={() => playSyl(s)} />;

/** Câu tiếng Trung có pinyin; chạm vào từ để xem nghĩa */
export function Sent({ s, size = 1, center, py, hl, tap = true }: { s: string; size?: 1 | 2 | 3; center?: boolean; py?: boolean | 'hide'; hl?: string; tap?: boolean }) {
  const mode = useStore((x) => x.set.py); const cards = useStore((x) => x.cards); const toks = useMemo(() => decode(s), [s]); const [open, setOpen] = useState<number | null>(null);
  const node = (k: (typeof toks)[number], i: number) => {
      if (!k.p.length) return <span key={i} className="tk pu"><span className="py" /><span className="zh">{k.t}</span></span>;
      const w = lookup(k.t, k.p); const known = mode === 'new' && w && !['new', 'learning'].includes(levelOf(cards[w.id])); const hide = py === 'hide' || (py !== true && (mode === 'tap' || known));
      const inner = <><span className={`py${hide && open !== i ? ' hid' : ''}`}>{k.p.map((x, j) => <span key={j} className={`t${toneOf(x)}`}>{j > 0 && /^[aoe]/i.test(x) ? "'" : ''}{mark(x)}</span>)}</span><span className="zh">{k.t}</span></>;
      if (!tap) return <span key={i} className={`tk${hl === k.t ? ' hl' : ''}`}>{inner}</span>;
      return <button type="button" key={i} className={`tk${hl === k.t ? ' hl' : ''}`} aria-label={`${k.t}, ${markWord(k.p)}, xem nghĩa`} onClick={(e) => { e.stopPropagation(); setOpen(i); }}>{inner}</button>;
    };
  // dấu câu luôn dính với từ đứng trước (hoặc sau, nếu là dấu mở) để không bị rơi xuống đầu dòng
  const groups: number[][] = []; toks.forEach((k, i) => { const last = groups.at(-1), prev = i ? toks[i - 1] : null; if (last && ((!k.p.length && !/^[“‘《（(]/.test(k.t)) || (prev && !prev.p.length && /[“‘《（(]$/.test(prev.t)))) last.push(i); else groups.push([i]); });
  return <span className={`sent sz${size}${center ? ' c' : ''}`} lang="zh-CN">
    {groups.map((g) => (g.length === 1 ? node(toks[g[0]], g[0]) : <span key={'g' + g[0]} className="nb">{g.map((i) => node(toks[i], i))}</span>))}
    {open != null && <Sheet onClose={() => setOpen(null)}><TokenInfo t={toks[open].t} p={toks[open].p} /></Sheet>}
  </span>;
}
function TokenInfo({ t, p }: { t: string; p: string[] }) {
  const w = lookup(t, p); const name = nameOf(t); const parts = !w && !name && [...t].length > 1 ? [...t].map((c, i) => ({ c, w: lookup(c, p[i] ? [p[i]] : []), p: p[i] })) : [];
  return <div className="stack">
    <div className="row"><div className="grow"><div className="zh" style={{ fontSize: 56 }}>{t}</div><Py p={p} /></div><Speak fill onPlay={() => playWord(t, p, 1)} /></div>
    <p style={{ fontSize: 21 }}>{w ? w.vi : name || parts.map((x) => `${x.c}: ${x.w?.vi || mark(x.p || 'a5')}`).join('; ')}</p>
    {!w && <div><span className="tag n">{name ? 'Tên riêng' : 'Cụm ghép, không nằm trong danh sách từ HSK'}</span></div>}
    {w && <><div className="row w"><span className="tag">{LV_NAME(w.lv)}</span>{w.hv && <span className="tag n">Hán Việt: {w.hv}</span>}</div><div className="sunk"><Sent s={w.ex} tap={false} py /><p className="mute">{w.ev}</p></div><a className="btn line" href={`#/tu/${encodeURIComponent(w.id)}`}>Xem chi tiết và cách viết</a></>}
  </div>;
}
export function Sheet({ children, onClose, label = 'Chi tiết' }: { children: ReactNode; onClose: () => void; label?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const old = document.activeElement as HTMLElement; ref.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }; const h = () => onClose(); window.addEventListener('keydown', k, true); window.addEventListener('hashchange', h); return () => { window.removeEventListener('keydown', k, true); window.removeEventListener('hashchange', h); old?.focus?.(); }; }, []);
  return <div className="sheet-bg" onClick={(e) => { e.stopPropagation(); if (e.target === e.currentTarget) onClose(); }}><div className="sheet" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref}><div className="row" style={{ justifyContent: 'flex-end', marginBottom: -48, zIndex: 2 }}><button className="ib" aria-label="Đóng" onClick={onClose}><X size={24} weight="bold" /></button></div>{children}</div></div>;
}
export const Bar = ({ v }: { v: number }) => <div className="bar" role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.max(0, Math.min(1, v)) * 100}%` }} /></div>;
export const How = ({ items }: { items: string[] }) => <ul className="how">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
/** **đậm** và xuống dòng trong đoạn văn */
export function Rich({ t }: { t: string }) { return <div className="stack s">{t.split('\n').map((l, i) => <p key={i}>{l.split(/(\*\*.+?\*\*)/).map((x, j) => (x.startsWith('**') ? <b key={j}>{x.slice(2, -2)}</b> : x))}</p>)}</div>; }
export function Seg<T extends string | number>({ v, set, items }: { v: T; set: (x: T) => void; items: [T, string][] }) {
  const box = useRef<HTMLDivElement>(null); const [more, setMore] = useState(''); const look = () => { const e = box.current; if (e) setMore(`${e.scrollLeft > 4 ? ' cl' : ''}${e.scrollLeft + e.clientWidth < e.scrollWidth - 4 ? ' cr' : ''}`); };
  useEffect(() => { const e = box.current, b = e?.querySelector<HTMLElement>('.on'); if (e && b) e.scrollLeft = b.offsetLeft - (e.clientWidth - b.offsetWidth) / 2; look(); }, [v, items.length]);
  return <div ref={box} className={`seg${more}`} role="tablist" onScroll={look}>{items.map(([k, l]) => <button key={k} role="tab" aria-selected={v === k} className={v === k ? 'on' : ''} onClick={() => set(k)}>{l}</button>)}</div>;
}
export const Fold = ({ t, children, open }: { t: string; children: ReactNode; open?: boolean }) => <details className="how-d" open={open}><summary>{t}<CaretDown size={18} weight="bold" /></summary><div style={{ paddingBottom: 6 }}>{children}</div></details>;

const cssv = (n: string) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const strokeUrl = (c: string) => `${BASE}strokes/${c.codePointAt(0)!.toString(16)}.json`;
export const strokeData = (c: string) => fetch(strokeUrl(c)).then((r) => { if (!r.ok) throw new Error('thiếu nét'); return r.json(); });
/** Chữ Hán trong ô 米字格, chạy nét được */
export function Stroke({ c, size = 160, auto, loop, light, mi = true, onClick }: { c: string; size?: number; auto?: boolean; loop?: boolean; light?: boolean; mi?: boolean; onClick?: boolean }) {
  const el = useRef<HTMLDivElement>(null); const w = useRef<HanziWriter | null>(null); const [bad, setBad] = useState(false);
  useEffect(() => {
    if (!el.current) return; el.current.innerHTML = ''; setBad(false); let live = true;
    const h = HanziWriter.create(el.current, c, { width: size, height: size, padding: size * 0.07, showOutline: true, strokeColor: light ? '#ffffff' : cssv('--ink'), outlineColor: light ? 'rgba(255,255,255,.18)' : cssv('--line'), radicalColor: light ? '#ff9a8b' : cssv('--red'), strokeAnimationSpeed: 1.1, delayBetweenStrokes: 160, delayBetweenLoops: 2600, charDataLoader: (ch: string, ok: (d: any) => void) => { strokeData(ch).then((d) => live && ok(d)).catch(() => live && setBad(true)); } } as any);
    w.current = h; const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; if (loop && !calm) h.loopCharacterAnimation(); else if (auto && !calm) h.animateCharacter();
    return () => { live = false; h.pauseAnimation?.(); };
  }, [c, size]);
  return <div className={`cell${mi ? ' mi' : ''}`} style={{ width: size, maxWidth: '100%' }} role={onClick ? 'button' : 'img'} tabIndex={onClick ? 0 : undefined} aria-label={`Chữ ${c}${onClick ? ', bấm để xem nét chạy' : ''}`} onKeyDown={(e) => { if (onClick && e.key === 'Enter') w.current?.animateCharacter(); }} onClick={() => onClick && w.current?.animateCharacter()}>{bad ? <span className="zh" style={{ fontSize: size * 0.72 }}>{c}</span> : null}<div ref={el} style={{ lineHeight: 0, display: bad ? 'none' : undefined }} /></div>;
}
export function WordRow({ w, right }: { w: Word; right?: ReactNode }) {
  return <a className="li h" href={`#/tu/${encodeURIComponent(w.id)}`}><span><span className="zh" lang="zh-CN">{w.zh}</span></span><span style={{ minWidth: 0 }}><Py p={w.p.split('.')} cls="b" /><br /><span className="mute">{w.vi}</span></span>{right ?? <SayWordStop w={w} />}</a>;
}
const SayWordStop = ({ w }: { w: Word }) => <span onClick={(e) => e.preventDefault()}><SayWord w={w} /></span>;
export const sentText = plain;
