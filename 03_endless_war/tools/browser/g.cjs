// normal-mode harness: patches Game via module import to expose game object
const L=require('./lib.cjs');exports.L=L;
exports.open=async(b,o)=>{const p=await L.open(b,o);
 // find game instance: normal build doesn't expose; hook by intercepting rAF-run object through module prototype
 await p.F.evaluate(async()=>{const im=JSON.parse(document.querySelector('script[type=importmap]').textContent).imports;const base=document.baseURI.replace(/index\.html.*|\?.*/,'');const u=im[base+'js/core/game.js'];const {Game}=await import(u);const f=Game.prototype.frame;Game.prototype.frame=function(n){window.__G=this;return f.call(this,n)};const up=Game.prototype.startStage;Game.prototype.startStage=function(...a){window.__G=this;return up.apply(this,a)}});
 return p};
exports.enter=async(p,zone,stage)=>{const F=p.F;await F.evaluate(()=>document.querySelector('#title-start').click());await p.waitForTimeout(500);await F.evaluate(()=>{const b=document.querySelector('#op-skip');if(b.offsetHeight)b.click()});await p.waitForTimeout(500);
 await F.evaluate(z=>document.querySelector(`#worldmap [data-zone="${z}"]`).click(),zone);await p.waitForTimeout(400);
 await F.evaluate(s=>[...document.querySelectorAll('#stage-list button')].find(x=>x.dataset.stage===s).click(),stage)};
exports.go=async(p,sortie=true)=>{const F=p.F;await F.evaluate(()=>document.querySelector('#menu-start').click());for(let i=0;i<70;i++){await p.waitForTimeout(400);const r=await F.evaluate(()=>{const k=document.querySelector('#story .st-skip');if(k){k.click();return 0}return !!document.querySelector('[data-brief-action=sortie]')&&!document.querySelector('#overlay').hidden});if(r)break}
 if(sortie)await F.evaluate(()=>document.querySelector('[data-brief-action=sortie]').click())};
