// 讀取 js/version.js 寫在 globalThis 的版本資訊；資料檔請一律透過 versioned() 取得網址。
const BUILD = globalThis.EW_BUILD || { VERSION: 'dev', THREE_REV: 'dev' };

export const VERSION = BUILD.VERSION;

/** 資料檔（JSON、圖、模型）的網址加上同一個 ?v= */
export function versioned(path) {
  return `${path}${path.includes('?') ? '&' : '?'}v=${VERSION}`;
}
