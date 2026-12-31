import { MEASURE } from '../lib/data';
import { markWord } from '../lib/text';
/** Lượng từ đi với danh từ: 一本书, 一杯茶. 一 đổi thanh theo chữ đứng sau. */
export function MeasureOf({ zh }: { zh: string }) {
  const m = MEASURE[zh]; if (!m) return null;
  return <p>Đếm bằng: {m.slice(0, 2).map((x, i) => { const [c, p] = x.split('|'); return <span key={i}>{i > 0 && ' hoặc '}<span className="zh" style={{ fontSize: 24 }}>一{c}{zh}</span> <span className="mute">({p.endsWith('4') || c === '个' ? 'yí' : 'yì'} {markWord([p])})</span></span>; })}</p>;
}
