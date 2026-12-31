/** Hình cắt ngang miệng, vẽ gần đúng: lưỡi đặt ở đâu, môi thế nào, hơi đi ra sao. Mặt quay sang trái. */
type Pt = [number, number]; type Lip = 'open' | 'shut' | 'bite' | 'round' | 'wide' | 'big';
const END: Pt[] = [[160, 126], [158, 152], [104, 150]];
const P: Record<string, { t: Pt[]; lip: Lip; hit?: Pt; nose?: boolean; tip: string }> = {
  labial: { t: [[84, 128], [72, 108], [94, 98], [120, 94], [146, 102]], lip: 'shut', hit: [47, 88], tip: 'Hai môi mím lại rồi mở ra' },
  bite: { t: [[84, 128], [72, 108], [94, 98], [120, 94], [146, 102]], lip: 'bite', hit: [55, 85], tip: 'Răng trên chạm nhẹ môi dưới' },
  alveolar: { t: [[86, 124], [71, 77], [88, 88], [114, 94], [144, 102]], lip: 'open', hit: [70, 73], tip: 'Đầu lưỡi chạm lợi trên' },
  dental: { t: [[84, 126], [65, 91], [86, 89], [114, 94], [144, 102]], lip: 'wide', hit: [62, 88], tip: 'Đầu lưỡi thẳng, sát sau răng' },
  retro: { t: [[92, 126], [86, 66], [98, 88], [120, 98], [146, 102]], lip: 'open', hit: [86, 61], tip: 'Đầu lưỡi cong lên vòm cứng' },
  palatal: { t: [[82, 128], [66, 106], [84, 74], [106, 61], [138, 88]], lip: 'wide', hit: [100, 56], tip: 'Mặt lưỡi nâng sát vòm, đầu lưỡi tì răng dưới' },
  velar: { t: [[86, 130], [78, 112], [100, 100], [124, 80], [145, 69]], lip: 'open', hit: [142, 64], tip: 'Cuống lưỡi nâng chạm vòm mềm' },
  i: { t: [[82, 128], [67, 104], [86, 80], [108, 67], [138, 90]], lip: 'wide', tip: 'Lưỡi cao phía trước, môi kéo sang hai bên' },
  v: { t: [[82, 128], [67, 104], [86, 80], [108, 67], [138, 90]], lip: 'round', tip: 'Lưỡi giữ như "i", môi tròn lại' },
  u: { t: [[88, 132], [82, 114], [102, 102], [126, 84], [146, 78]], lip: 'round', tip: 'Lưỡi rút về sau, môi tròn nhỏ' },
  o: { t: [[88, 132], [80, 116], [102, 106], [126, 94], [146, 90]], lip: 'round', tip: 'Môi tròn, miệng mở vừa' },
  e: { t: [[86, 132], [76, 114], [98, 104], [124, 91], [146, 90]], lip: 'open', tip: 'Lưỡi rút về sau, môi thả lỏng, không tròn' },
  a: { t: [[86, 138], [74, 122], [96, 118], [122, 114], [146, 116]], lip: 'big', tip: 'Miệng mở to, lưỡi hạ thấp' },
  n: { t: [[86, 124], [71, 77], [88, 88], [114, 94], [144, 102]], lip: 'open', hit: [70, 73], nose: true, tip: 'Kết thúc: đầu lưỡi chạm lợi trên, hơi ra mũi' },
  ng: { t: [[86, 132], [78, 116], [100, 104], [124, 82], [145, 69]], lip: 'big', hit: [142, 64], nose: true, tip: 'Kết thúc: cuống lưỡi nâng lên, đầu lưỡi không chạm, hơi ra mũi' },
};
const spline = (p: Pt[]) => { const n = p.length; let d = `M${p[0]}`; for (let i = 0; i < n; i++) { const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n], k = 0.17; d += `C${b[0] + (c[0] - a[0]) * k} ${b[1] + (c[1] - a[1]) * k} ${c[0] - (e[0] - b[0]) * k} ${c[1] - (e[1] - b[1]) * k} ${c[0]} ${c[1]}`; } return d + 'Z'; };
const LIPS: Record<Lip, [string, string]> = {
  shut: ['M55 66C46 68 40 74 40 81C40 86 45 88 52 88L60 84Z', 'M60 92L52 88C45 88 41 91 41 97C42 105 50 110 60 110Z'], open: ['M55 64C46 66 41 71 41 77C42 82 48 83 58 80Z', 'M60 104L50 98C44 98 41 102 42 108C44 115 52 119 62 119Z'],
  wide: ['M58 64C50 66 47 71 48 76C49 80 54 81 60 79Z', 'M62 101L55 97C49 97 47 101 48 106C50 112 56 115 64 115Z'], bite: ['M55 62C46 64 42 68 42 73C43 78 48 79 57 77Z', 'M62 92L55 85C48 84 44 88 44 95C46 104 53 109 62 110Z'],
  round: ['M56 66C44 67 31 73 31 80C32 85 40 86 58 83Z', 'M60 99L42 94C34 94 31 98 33 104C38 112 50 115 62 115Z'], big: ['M55 60C46 62 41 67 41 73C42 78 48 79 58 76Z', 'M62 116L52 112C46 112 43 116 44 122C47 129 55 132 66 132Z'],
};
export const placeOf = (kind: 'i' | 'f', id: string): string | null => kind === 'i' ? ({ b: 'labial', p: 'labial', m: 'labial', f: 'bite', d: 'alveolar', t: 'alveolar', n: 'alveolar', l: 'alveolar', g: 'velar', k: 'velar', h: 'velar', j: 'palatal', q: 'palatal', x: 'palatal', zh: 'retro', ch: 'retro', sh: 'retro', r: 'retro', z: 'dental', c: 'dental', s: 'dental' } as Record<string, string>)[id] || null
  : id === 'ii' ? 'dental' : id === 'iii' || id === 'er' ? 'retro' : P[id] ? id : /ng$/.test(id) ? 'ng' : /n$/.test(id) ? 'n' : null;
const PUFF = new Set(['p', 't', 'k', 'q', 'ch', 'c']);
export function Mouth({ kind, id, w = 220 }: { kind: 'i' | 'f'; id: string; w?: number }) {
  const k = placeOf(kind, id); if (!k) return null; const s = P[k], puff = kind === 'i' && PUFF.has(id), nose = s.nose || (kind === 'i' && (id === 'm' || id === 'n')); const [up, lo] = LIPS[s.lip]; const jaw = s.lip === 'big' ? 12 : 0;
  return <figure className="mouth"><svg viewBox="0 0 206 172" width={w} role="img" aria-label={`Khẩu hình: ${s.tip}`}>
    <path d={`M60 14C44 20 34 38 26 50C24 55 32 57 44 58L55 64M60 ${113 + jaw}C52 ${122 + jaw} 54 ${134 + jaw} 66 ${142 + jaw}C80 150 104 158 130 164M182 14V166`} fill="none" stroke="var(--mute)" strokeWidth="2.4" strokeLinecap="round" />
    <path d={`M61 80L64 66C78 57 90 50 104 50C122 50 134 56 144 62C152 67 156 ${nose ? '80 154 92C150 92 146 82 138 76' : '70 166 70C160 74 150 74 142 70'}C130 62 118 58 104 58C90 58 78 66 68 76Z`} fill="var(--red-soft)" stroke="var(--red)" strokeWidth="1.8" strokeLinejoin="round" />
    <path d="M57 78L62 78L63 90L59 90Z" fill="var(--card)" stroke="var(--mute)" strokeWidth="1.8" /><path d={`M61 ${100 + jaw}L66 ${100 + jaw}L68 ${112 + jaw}L62 ${112 + jaw}Z`} fill="var(--card)" stroke="var(--mute)" strokeWidth="1.8" />
    <path d={spline([...s.t, ...END])} fill="color-mix(in srgb, var(--red) 62%, var(--card))" /><path d={up} fill="var(--red)" opacity=".85" /><path d={lo} fill="var(--red)" opacity=".85" />
    {s.hit && <circle cx={s.hit[0]} cy={s.hit[1]} r="7" fill="none" stroke="var(--blue)" strokeWidth="3" />}
    {puff && <path d="M28 80H8M26 90H4M28 100H10" stroke="var(--blue)" strokeWidth="3" strokeLinecap="round" />}{nose && <path d="M150 48C120 32 80 34 46 50M46 50L56 40M46 50L59 53" fill="none" stroke="var(--blue)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />}
  </svg><figcaption>{s.tip}{puff ? ', bật hơi mạnh' : ''}. <span className="mute">Hình vẽ gần đúng.</span></figcaption></figure>;
}
