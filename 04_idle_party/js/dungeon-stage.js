import {createScene} from './scene.js?v=20261231-R6.8-monsters1';

// Battle time and rewards belong to the session. Only animate the visible room.
const stages=new WeakMap();
export function showDungeonStage(canvas, fight, stageArt) {
  let stage=stages.get(canvas);
  if (!stage) {
    const scene=createScene(canvas,{stageArt,party:fight.party});
    stage={scene};
    stages.set(canvas,stage);
    function draw(ms) {
      if (!canvas.isConnected || !canvas.getClientRects().length) {
        scene.destroy();
        stages.delete(canvas);
        return;
      }
      scene.render(stage.view,ms/1000);
      requestAnimationFrame(draw);
    }
    requestAnimationFrame(draw);
  }
  // A room can change between two HUD paints. Don't draw the next enemy in
  // this room, or skip a lethal hit when gameplay has already settled it.
  stage.view={...fight,enemy:{...fight.enemy},events:fight.events.slice()};
  stage.scene.render(stage.view);
}

export function showDungeonFinish(canvas, run) {
  const stage=stages.get(canvas);
  if (!stage || !run || !['won','choice','defeat'].includes(run.status)) return false;
  const now=performance.now();
  if (!stage.until) {
    const won=run.status!=='defeat';
    const fight=run.fight;
    const events=fight.events.filter(e=>e.type!=='sideVictory' && e.type!=='defeat');
    stage.view={...fight,events,lastEvent:events.at(-1),phase:'battle',
      enemy:{...fight.enemy,windup:0},finishAt:now/1000,won};
    stage.until=now+(matchMedia('(prefers-reduced-motion: reduce)').matches?300:760);
    canvas.dataset.outcome=won?'victory':'defeat';
    const board=canvas.closest('.side-expeditions,.mat-fight');
    for(const button of board.querySelectorAll('button'))button.disabled=true;
    board.querySelector('progress').value=Math.max(0,fight.enemy.hp);
    board.querySelector('.side-warning,[data-mat-round]').textContent=won?'守衛已擊倒':'小隊戰敗';
    const hp=board.querySelector('[data-mat-hp]');
    if(hp)hp.textContent=Math.max(0,Math.ceil(fight.enemy.hp))+' / '+fight.enemy.maxHp;
  }
  return now<stage.until;
}
