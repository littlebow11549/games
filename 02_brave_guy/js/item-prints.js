// Drawn item art (AR-120): button pictures, and wordless prints for the models. The words are added here in the
// player's language, so the art itself never carries any.
const DIR = '../assets/runtime/pic/items/own/brave_guy_item_', KINDS = ['toss', 'bomb', 'roll', 'slip', 'decoy'], FOODS = ['riceball', 'chicken', 'bento', 'bun', 'cocoa'];
const SHEETS = { angel: ['bingo', 'jackbox', 'circusball'], nightmare: ['ledger', 'suitcase', 'giftwrap'], food: ['mug', 'chickenbucket', 'riceball'] };
const url = (name) => new URL(`${DIR}${name}_v1.webp`, import.meta.url).href;
const load = (src) => new Promise((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => fail(new Error('item art ' + src)); i.src = src; });
const sheets = new Map();
let speak = null;

/** Everything one place needs: the model prints, and the button pictures that replace the model photographs. */
export async function loadPrints(set, language) {
  const icons = Object.fromEntries([...(SHEETS[set] ? KINDS.map((k) => [k, url(`own_${set}_${k}`)]) : []), ...FOODS.map((k) => [k, url(`own_food_${k}`)])]);
  await Promise.all([...[...(SHEETS[set] || []), ...SHEETS.food].filter((n) => !sheets.has(n)).map(async (n) => sheets.set(n, await load(url('print_' + n)))), ...Object.values(icons).map(load)]);
  speak = language; return icons;
}
export const sheet = (name) => sheets.get(name);
/** Which language the labels are in; the original art is Chinese only. */
export const tongue = () => { const l = speak?.() || ''; return l === 'en' || l === 'ja' ? l : 'zh'; };
const WORDS = {
  bingo: ['情勒賓果', 'GUILT BINGO', '罪悪感ビンゴ'], bingo0: ['為你好', 'FOR YOUR\nGOOD', '君の\nため'], bingo1: ['失望', 'SO\nSAD', 'がっかり'], bingo2: ['忍一下', 'BEAR\nIT', '我慢\nして'], bingo3: ['你變了', "YOU'VE\nCHANGED", '変わっ\nたね'],
  bubble: ['泡泡', 'BUBBLE', 'シャボン'], wait: ['請稍候', 'PLEASE WAIT', 'お待ちを'], ledger: ['舊帳', 'OLD GRUDGES', '恨み帳'], bag: ['情緒包袱', 'EMOTIONAL\nBAGGAGE', '心のお荷物'], soup: ['心靈雞湯', 'SOUL SOUP', '心のスープ'],
  sad0: ['我很', "I'M", 'もう'], 失望: ['失望', 'LET\nDOWN', '失望'], 無奈: ['無奈', 'SO\nTIRED', 'うんざり'], gift: ['都是\n為你好', 'FOR YOUR\nOWN GOOD', 'ぜんぶ\n君のため'],
  bun: ['福利社', 'CANTEEN', '購買部'], riceball: ['鮭魚', 'SALMON', '鮭'], chicken: ['炸雞', 'FRIED\nCHICKEN', 'チキン'],
};
export const word = (key) => WORDS[key][['zh', 'en', 'ja'].indexOf(tongue())];
/** Every label's letters, so the display font is ready before anything is painted. */
export const LETTERS = Object.values(WORDS).flat().join('').replace(/\s/g, '');
