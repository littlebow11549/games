// 存檔：localStorage。評測模式（?dev=all）使用獨立的鍵，永遠不寫正式進度。
export const SAVE_KEY = 'endlesswar.save.v1';
export const DEV_SAVE_KEY = 'endlesswar.save.dev';

const blank = () => ({ version: 1, cleared: {}, best: {}, settings: {} });

function safeStorage(storage) {
  // 隱私模式或被封鎖時 localStorage 會丟例外；退回記憶體存檔，遊戲照常進行
  const mem = new Map();
  const fallback = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) };
  if (!storage) return fallback;
  try { storage.getItem('__probe__'); return storage; } catch { return fallback; }
}

export function createSave({ storage = globalThis.localStorage, dev = false } = {}) {
  const store = safeStorage(storage);
  const key = dev ? DEV_SAVE_KEY : SAVE_KEY;
  let data = blank();
  try {
    const raw = store.getItem(key);
    if (raw) data = { ...blank(), ...JSON.parse(raw) };
  } catch { data = blank(); }

  const write = () => { try { store.setItem(key, JSON.stringify(data)); } catch { /* 存不進去就只留在記憶體 */ } };

  return {
    key,
    dev,
    get data() { return data; },
    isCleared(id) { return Boolean(data.cleared[id]); },
    /** 通關：記錄最佳時間；回傳是否第一次通關 */
    markCleared(id, seconds) {
      const first = !data.cleared[id];
      data.cleared[id] = true;
      if (!(data.best[id] <= seconds)) data.best[id] = Math.round(seconds);
      write();
      return first;
    },
    setSetting(name, value) { data.settings[name] = value; write(); },
    reset() { data = blank(); write(); },
  };
}
