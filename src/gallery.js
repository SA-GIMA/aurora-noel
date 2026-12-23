// 回忆相册：IndexedDB 本地存储，照片以相框形式挂到树旁
const DB_NAME = 'aurora-noel';
const STORE = 'photos';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(out?.result);
    t.onerror = () => reject(t.error);
  });
}

export const photoStore = {
  async all() {
    const arr = (await tx('readonly', (s) => s.getAll())) || [];
    return arr.sort((a, b) => a.ts - b.ts);
  },
  async add(blob) {
    const id = `p_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    await tx('readwrite', (s) => s.put({ id, blob, ts: Date.now() }));
    return id;
  },
  async remove(id) {
    await tx('readwrite', (s) => s.delete(id));
  },
  async clear() {
    await tx('readwrite', (s) => s.clear());
  },
};
