import { RepeatWrapping } from '../vendor/three/three.module.min.js';
// Drawn item art (AR-120 own items and food, AR-121 stage items): button pictures, and wordless prints for the models. The words are added here in the
// player's language, so the art itself never carries any.
const DIR = '../assets/runtime/pic/items/', KINDS = ['toss', 'bomb', 'roll', 'slip', 'decoy'], FOODS = ['riceball', 'chicken', 'bento', 'bun', 'cocoa'];
const SHEETS = { angel: ['bingo', 'jackbox', 'circusball'], nightmare: ['ledger', 'suitcase', 'giftwrap'], food: ['mug', 'chickenbucket', 'riceball'] };
const STAGE = { campus: ['notebook', 'clockface', 'bucketlabel', 'board'], night: ['pumpkin', 'plaid'], office: ['folder', 'sticky', 'printer', 'coffeecup', 'board'] };
const url = (name, folder = 'own') => new URL(`${DIR}${folder}/brave_guy_item_${name}_v1.webp`, import.meta.url).href;
const load = (src) => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => fail(new Error('item art ' + src)); i.src = src; });
const sheets = new Map();
let speak = null;

/** Everything one place needs: the model prints, and the button pictures that replace the model photographs. */
export async function loadPrints(set, language, stage = false) {
  const staged = stage && STAGE[set], list = [...(SHEETS[set] || []).map((n) => [n]), ...(staged || []).map((n) => [n, 'stage']), ...SHEETS.food.map((n) => [n])];
  const icons = Object.fromEntries([...(SHEETS[set] ? KINDS.map((k) => [k, url(`own_${set}_${k}`)]) : staged ? KINDS.map((k) => [k, url(`stage_${set}_${k}`, 'stage')]) : []), ...FOODS.map((k) => [k, url(`own_food_${k}`)])]);
  await Promise.all([...list.filter(([n]) => !sheets.has(n)).map(async ([n, folder]) => sheets.set(n, await load(url('print_' + n, folder)))), ...Object.values(icons).map(load)]);
  speak = language; return icons;
}
export const sheet = (name) => sheets.get(name);
/** Which language the labels are in; the original art is Chinese only. */
export const tongue = () => { const l = speak?.() || ''; return l === 'en' || l === 'ja' ? l : 'zh'; };
const WORDS = {
  bingo: ['情勒賓果', 'GUILT BINGO', '罪悪感ビンゴ'], bingo0: ['為你好', 'FOR YOUR\nGOOD', '君の\nため'], bingo1: ['失望', 'SO\nSAD', 'がっかり'], bingo2: ['忍一下', 'BEAR\nIT', '我慢\nして'], bingo3: ['你變了', "YOU'VE\nCHANGED", '変わっ\nたね'],
  bubble: ['泡泡', 'BUBBLE', 'シャボン'], wait: ['請稍候', 'PLEASE WAIT', 'お待ちを'], ledger: ['舊帳', 'OLD GRUDGES', '恨み帳'], bag: ['情緒包袱', 'EMOTIONAL\nBAGGAGE', '心のお荷物'], soup: ['心靈雞湯', 'SOUL SOUP', '心のスープ'],
  sad0: ['我很', "I'M", 'もう'], 失望: ['失望', 'LET\nDOWN', '失望'], 無奈: ['無奈', 'SO\nTIRED', 'うんざり'], gift: ['都是\n為你好', 'FOR YOUR\nOWN GOOD', 'ぜんぶ\n君のため'],
  notebook: ['作業簿', 'HOMEWORK', '宿題ノート'], slogan: ['明天再寫', 'DO IT TOMORROW', '明日やる'], eraser: ['擦掉黑歷史', 'ERASE MY PAST', '黒歴史を消す'], bucket: ['小心地滑', 'WET FLOOR', '足元注意'],
  campus: ['上課中', 'IN CLASS', '授業中'], campus2: ['本人有在聽', 'TOTALLY LISTENING', 'ちゃんと聞いてます'], office: ['加班中', 'WORKING LATE', '残業中'], office2: ['其實在放空', 'ACTUALLY ZONED OUT', '実は放心中'],
  folder: ['最終版', 'FINAL', '最終版'], folder2: ['第 37 次修改', 'REVISION 37', '修正 37 回目'], redo: ['再改一版', 'ONE MORE DRAFT', 'もう一回修正'], redo2: ['其實第一版好', 'V1 WAS BETTER', '最初のが良かった'],
  urgent: ['急件', 'URGENT', '至急'], reply: ['速回', 'REPLY\nNOW', '即返信'], jam: ['卡紙', 'JAM', '紙詰まり'], cup: ['加班\n特調', 'OVERTIME\nBLEND', '残業\nブレンド'],
  bun: ['福利社', 'CANTEEN', '購買部'], riceball: ['鮭魚', 'SALMON', '鮭'], chicken: ['炸雞', 'FRIED\nCHICKEN', 'チキン'],
};
export const word = (key) => WORDS[key][['zh', 'en', 'ja'].indexOf(tongue())];
/** Every label's letters, so the display font is ready before anything is painted. */
export const LETTERS = Object.values(WORDS).flat().join('').replace(/\s/g, '');

/** Tools for putting drawn art on a model: each picture is made once per language. */
export function printShop({ paint, text }) {
  const maps = new Map(), once = (key, make) => { key += tongue(); if (!maps.has(key)) maps.set(key, make()); return maps.get(key); };
  /** Text that shrinks to fit its label; \n starts a new line. */
  const letter = (g, s, x, y, w, size, color, stroke) => { const L = s.split('\n'); g.font = `900 100px "BG Black","Noto Sans TC",sans-serif`; const fit = Math.min(size, w / Math.max(...L.map((l) => g.measureText(l).width)) * 100); L.forEach((l, i) => text(g, l, x, y + (i - (L.length - 1) / 2) * fit * 1.08, fit, color, stroke)); };
  /** A drawn print at its master size W x H, with words added on top; null while the original look is in use. `turn` slides a wrap-around print so its picture faces front. */
  const print = (name, W, H, words = () => {}, key = name, turn = 0) => sheet(name) ? once('print' + key, () => { const i = sheet(name), m = paint(i.naturalWidth, i.naturalHeight, (g, w, h) => { g.drawImage(i, 0, 0, w, h); g.scale(w / W, h / H); words(g); }); if (turn) { m.wrapS = RepeatWrapping; m.offset.x = turn; } return m; }) : null;
  /** Repaints a yellow print in another colour, leaving one box (its label) as drawn. */
  const recolor = (g, W, H, box, hue, shade) => { g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(...box); g.clip('evenodd'); g.globalCompositeOperation = 'color'; g.fillStyle = hue; g.fillRect(0, 0, W, H); if (shade) { g.globalCompositeOperation = 'multiply'; g.fillStyle = shade; g.fillRect(0, 0, W, H); } g.restore(); };
  return { once, letter, print, recolor };
}
