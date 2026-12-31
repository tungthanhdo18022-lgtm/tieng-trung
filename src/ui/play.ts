import { playWord, playSyl } from '../lib/audio';
/** phát một từ có pinyin cho sẵn (dùng trong khoá nhập môn) */
export const playPy = (zh: string, p: string[]) => (p.length === 1 ? playSyl(p[0]) : playWord(zh, p, 1));
