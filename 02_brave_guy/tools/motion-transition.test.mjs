import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {PoseTransition,useNewMotion} from '../js/motion-transition.js';
function setup(){
 const root=new T.Object3D();root.name='Body';
 const mixer=new T.AnimationMixer(root);
 const action=(name,x)=>mixer.clipAction(new T.AnimationClip(name,1,[new T.VectorKeyframeTrack('Body.position',[0,1],[x,0,0,x,0,0])]));
 const a=action('idle',0),b=action('attack',1),c=action('hit',-1);
 const transition=new PoseTransition(T,mixer,[a,b,c]);
 const tick=dt=>{transition.update(dt);mixer.update(dt);};
 transition.to(a,0);return {root,mixer,a,b,c,transition,tick};
}
test('new motion is the official default with URL-only legacy comparison',()=>{
 assert.equal(useNewMotion(''),true);assert.equal(useNewMotion('?dev=all'),true);assert.equal(useNewMotion('?motion=new'),true);
 assert.equal(useNewMotion('?motion=old'),false);assert.equal(useNewMotion('?dev=all&motion=old'),false);assert.equal(useNewMotion('?materials=old'),true);
});
test('interrupting a partial fade never resets the source weight',()=>{
 const {root,b,c,transition,tick}=setup();transition.to(b,.1);tick(.02);const displayed=root.position.x;
 assert.ok(displayed>0&&displayed<1);
 transition.to(c,.1);tick(0);assert.ok(Math.abs(root.position.x-displayed)<1e-7);
 tick(.1);assert.equal(root.position.x,-1);assert.equal(c.getEffectiveWeight(),1);
});
test('retriggering the same one-shot retains the displayed pose then restarts',()=>{
 const {root,b,transition,tick}=setup();transition.to(b,.1);tick(.02);const displayed=root.position.x;
 b.reset();transition.to(b,.04);tick(0);assert.ok(Math.abs(root.position.x-displayed)<1e-7);
 tick(.04);assert.equal(root.position.x,1);
});
test('rapid interruption stays bounded and restores nonanimated properties smoothly',()=>{
 const {root,mixer,a,b,c,transition,tick}=setup();
 for(let i=0;i<80;i++){const before=root.position.x;transition.to([a,b,c][i%3],.08);tick(0);assert.ok(Math.abs(root.position.x-before)<1e-6);tick(.005);}
 transition.to(a,.08);tick(.1);assert.equal(root.position.x,0);
 assert.equal([a,b,c,transition.pose].filter(x=>x.isRunning()).length,1);
 assert.equal(mixer._actions.length,4);transition.dispose();assert.equal(mixer._actions.length,3);
});
