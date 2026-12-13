import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { Game } = await import('../../js/core/game.js');

for (const id of ['1-2', '2-2']) {
  test(id + ' leads to the epilogue, then unloads the maze and keeps victory music', () => {
    let finish, recorded = 0;
    const stage = {id, beat(name, cb) { assert.equal(name, 'after_duel'); finish = cb; }};
    const game = {
      stage, flags: { director:true }, root:{ dataset:{} },
      cleanup() { this.stage = null; },
      audio:{ stageMusic(track) { assert.equal(track, 'bgm_win'); } },
    };
    Game.prototype.finishDuel.call(game, stage, () => {
      assert.equal(game.stage, stage);
      recorded++;
    });
    assert.equal(game.root.dataset.clearedDuel, id);
    assert.equal(recorded, 0);
    finish();
    assert.equal(game.stage, null);
    assert.equal(game.phase, 'result');
    Game.prototype.updateMusic.call(game);
    finish();
    assert.equal(recorded, 1);
  });
}
