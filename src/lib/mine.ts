/** Đoạn nghe tự tạo: chỉ nằm trong IndexedDB của trình duyệt này, không gửi đi đâu. */
export type Mine = { id: string; s: string; u: string[]; vi: string; t: number; day: string; blob: Blob };
const open = () => new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('han-cua-minh', 1); r.onupgradeneeded = () => r.result.createObjectStore('clip', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const db = await open(); try { return await new Promise<T>((res, rej) => { const t = db.transaction('clip', mode), q = fn(t.objectStore('clip')); t.oncomplete = () => res(q.result); t.onerror = t.onabort = () => rej(t.error); }); } finally { db.close(); } }
export const allMine = () => run<Mine[]>('readonly', (s) => s.getAll()).then((a) => a.sort((x, y) => (x.id < y.id ? 1 : -1)));
export const putMine = (m: Mine) => run('readwrite', (s) => s.put(m));
export const delMine = (id: string) => run('readwrite', (s) => s.delete(id));
