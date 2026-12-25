// First-time battle lessons: one short hint at a time, remembered in the save once learned.
// Steps with `done` stay until the player does the thing; the others show for a few seconds.
export const LESSONS = [
  { id: 'transform', when: c => c.canTransform && c.form !== 'brave' && c.courageFull, done: c => c.form === 'brave',
    text: ['勇氣集滿了！按「變身」。', 'Courage is full! Press Transform.', '勇気が満タン！「変身」を押そう。'],
    pc: ['勇氣集滿了！按空白鍵變身。', 'Courage is full! Press Space to transform.', '勇気が満タン！スペースキーで変身。'] },
  { id: 'ult', when: c => c.ultReady, done: c => c.ultUsed,
    text: ['氣集滿了！按發亮的大招鍵。', 'Qi is full! Tap the glowing ultimate button.', '気が満タン！光っている必殺技ボタンを押そう。'],
    pc: ['氣集滿了！按 F 放大招。', 'Qi is full! Press F for your ultimate.', '気が満タン！Fキーで必殺技。'] },
  { id: 'rescue', when: c => c.rescued,
    text: ['倒下時小天使會救你一次。愛心是剩下的次數。', 'The angel revives you when you fall. Hearts show the tries left.', '倒れると小天使が助けてくれる。ハートは残り回数。'] },
  { id: 'guilt', when: c => c.guilt >= .35,
    text: ['挨打會漲罪惡感（紫條）。集滿會爆發，震開周圍的敵人。', 'Taking hits builds Guilt (purple). When full it bursts and knocks enemies back.', 'ダメージを受けると罪悪感（紫）がたまる。満タンで爆発し、周りの敵を吹き飛ばす。'] },
  { id: 'brave', when: c => c.form === 'brave',
    text: ['變身中！綠條會慢慢減少，用完就變回來。快放招式！', 'Transformed! The green bar drains; when empty you change back. Use your skills!', '変身中！緑のゲージが切れると元に戻る。今のうちに技を使おう！'] },
  { id: 'hit', when: c => c.stage === 0, done: c => c.kills >= 3 || c.combo >= 5,
    text: ['點拳頭出拳，打倒小怪。', 'Tap the fist to punch the enemies.', '拳のボタンで攻撃。敵を倒そう。'],
    pc: ['按滑鼠左鍵出拳，打倒小怪。', 'Left click to punch the enemies.', '左クリックでパンチ！敵を倒そう。'] },
  { id: 'dodge', when: c => c.stage <= 1 && c.enemyNear, done: c => c.perfects >= 1 || c.dodges >= 4,
    text: ['敵人出手的瞬間，貼著牠按閃避。勇氣漲最快！', 'Dodge right as an enemy swings. That fills Courage fastest!', '敵が殴る瞬間に、すぐそばで回避。勇気が一気にたまる！'],
    pc: ['敵人出手的瞬間，貼著牠按右鍵閃避。勇氣漲最快！', 'Right click to dodge right as an enemy swings. That fills Courage fastest!', '敵が殴る瞬間に、すぐそばで右クリック回避。勇気が一気にたまる！'] },
  { id: 'courage', when: c => c.stage <= 1 && c.canTransform && c.form !== 'brave', done: c => c.courageFull,
    text: ['打中和閃避都會集勇氣（綠條）。集滿就能變身。', 'Hits and dodges fill Courage (green). Fill it to transform.', '攻撃と回避で勇気（緑）がたまる。満タンで変身できる。'] },
];
const HOLD = 6;

export function createCoach({ known, learn }) {
  let current = null, left = 0, notice = null;
  return {
    reset() { current = null; notice = null; },
    // A one-off message from the game itself; it takes priority over lessons.
    notice(text, seconds = HOLD) { notice = { text, left: seconds }; },
    // Returns the [zh, en, ja] text to show, or null.
    tick(c, dt) {
      if (notice) { notice.left -= dt; if (notice.left > 0) return notice.text; notice = null; }
      if (current) {
        left -= dt;
        if (current.done ? current.done(c) : left <= 0) { learn(current.id); current = null; }
      }
      const next = LESSONS.find(l => !known(l.id) && l.when(c));
      // A more urgent lesson may interrupt; the interrupted one comes back later.
      if (next && next !== current && (!current || LESSONS.indexOf(next) < LESSONS.indexOf(current))) { current = next; left = HOLD; }
      return current ? (c.touch ? current.text : current.pc || current.text) : null;
    },
  };
}
