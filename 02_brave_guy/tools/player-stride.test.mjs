import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {clone} from '../vendor/three/addons/utils/SkeletonUtils.js';
import {loadRig, models} from './glb-fixture.mjs';
import {buildPlayerStride} from '../js/player-stride.js';
import {prepareStrideSkin} from '../js/player-skin.js';
import {polishActorClip} from '../js/motion-polish.js';
import {PoseTransition} from '../js/motion-transition.js';
import {GltfVisual, usePlayerStride} from '../js/visuals.js';

const roles = ['student', 'worker', 'brave', 'nightmare', 'angel_playable'];
const range = a => Math.max(...a) - Math.min(...a);
function covariance(a,b) {
  const mean = a.reduce((x,y) => x+y) / a.length;
  return a.reduce((sum,x,i) => sum+(x-mean)*b[i],0);
}

for (const role of roles) {
  test(role+' stride on the shipped rig keeps both contacts, balance and arm timing', async () => {
    const cfg = models[role], {scene,animations} = await loadRig(cfg.url);
    const source = T.AnimationClip.findByName(animations,cfg.clips.run);
    const scale = cfg.height / new T.Box3().setFromObject(scene).getSize(new T.Vector3()).y;
    const bind = [];
    scene.traverse(o => { if (o.isBone) bind.push([o,o.position.clone(),o.quaternion.clone()]); });
    const gaits = buildPlayerStride(T,scene,source,role,cfg.rotationY);
    for (const [bone,pos,rotation] of bind) {
      assert.ok(pos.equals(bone.position) && rotation.equals(bone.quaternion));
    }
    const at = name => scene.getObjectByName((role==='worker'?'':'mixamorig')+name)
      .getWorldPosition(new T.Vector3()).applyAxisAngle(new T.Vector3(0,1,0),cfg.rotationY||0).multiplyScalar(scale);
    const mixer = new T.AnimationMixer(scene);
    for (const [mode,gait] of Object.entries(gaits)) {
      const run = mode==='run';
      assert.equal(gait.stance,run ? .25 : .55);
      const clip = polishActorClip(T,scene,gait.clip,role,'run');
      for (const track of clip.tracks) assert.ok(track.values.every(Number.isFinite));
      mixer.clipAction(clip).play();
      for (const [leg,side] of ['Left','Right'].entries()) {
        const [thigh,knee,foot,wrist] = role==='worker'
          ? ['Thigh','Shin','Foot','Hand'].map(n=>side[0]+'_'+n)
          : ['UpLeg','Leg','Foot','Hand'].map(n=>side+n);
        const seek = phase => mixer.setTime((phase+.5*leg)%1);
        seek(0);
        const strike = at(foot), length = at(thigh).distanceTo(at(knee))+at(knee).distanceTo(strike);
        for (let i=0;i<=40;i++) {
          const phase = gait.stance*i/40;
          seek(phase);
          const planted = at(foot);
          planted.z += phase*gait.stride*scale;
          assert.ok(planted.distanceTo(strike)<.006,mode+' stance drift '+planted.distanceTo(strike));
        }
        seek((1+gait.stance)*.5);
        assert.ok(at(foot).y-strike.y > (run ? .17 : .065),mode+' swing clearance');
        const arm=[],ankle=[],head=[],angles=[];
        for (let i=0;i<=96;i++) {
          seek(i/96);
          const hip=at('Hips'), upper=at('Head').sub(hip);
          const lean=Math.atan2(upper.z,upper.y)*180/Math.PI;
          assert.ok(run ? lean>5 && lean<17 : lean>0 && lean<6, mode+' lean '+lean);
          head.push(at('Head').y/length);
          arm.push(at(wrist).z-hip.z);
          ankle.push(at(foot).z-hip.z);
          angles.push(at(knee).sub(at(thigh)).angleTo(at(foot).sub(at(knee)))*180/Math.PI);
        }
        const corr=covariance(arm,ankle)/Math.sqrt(covariance(arm,arm)*covariance(ankle,ankle));
        assert.ok(corr<-.9,mode+' opposite arm '+corr);
        assert.ok(range(head)<.115,mode+' head travel '+range(head));
        assert.ok(angles.slice(2).every((v,i)=>Math.abs(v-angles[i])<19),mode+' knee snap');
      }
      mixer.stopAllAction();
    }
  });

  test(role+' stride skin changes only the moving player and restores the original for attacks', async () => {
    const {scene}=await loadRig(models[role].url);
    const player=clone(scene);
    player.updateMatrixWorld(true);
    const original=scene.getObjectByProperty('isSkinnedMesh',true).geometry;
    const mesh=player.getObjectByProperty('isSkinnedMesh',true);
    const before=original.attributes.skinWeight.array.slice();
    const swap=prepareStrideSkin(T,player,role,new T.Box3().setFromObject(scene));
    assert.equal(mesh.geometry,original);
    swap?.(1);
    assert.equal(mesh.geometry===original,role==='brave');
    assert.equal(mesh.geometry.attributes.position,original.attributes.position);
    const weights=mesh.geometry.attributes.skinWeight;
    for (let i=0;i<weights.count;i++) {
      const v=new T.Vector4().fromBufferAttribute(weights,i);
      assert.ok(Math.abs(v.x+v.y+v.z+v.w-1)<1e-4 && Math.min(v.x,v.y,v.z,v.w)>=0);
    }
    if (swap) {
      const stride=mesh.geometry;
      swap(.5);
      assert.notEqual(mesh.geometry,original);
      assert.notEqual(mesh.geometry,stride);
      const mixed=mesh.geometry.attributes.skinWeight;
      for (let i=0;i<mixed.count;i++) {
        const v=new T.Vector4().fromBufferAttribute(mixed,i);
        assert.ok(Math.abs(v.x+v.y+v.z+v.w-1)<1e-4 && Math.min(v.x,v.y,v.z,v.w)>=0);
      }
      swap(0);
    }
    assert.equal(mesh.geometry,original);
    assert.deepEqual(original.attributes.skinWeight.array,before);
  });
}

test('starting, changing speed, interrupting and stopping restore the correct clip and skin', () => {
  const actor=Object.create(GltfVisual.prototype);
  const root=new T.Group(), mixer=new T.AnimationMixer(root);
  const action=name=>mixer.clipAction(new T.AnimationClip(name,1,[]));
  const skins=[];
  Object.assign(actor,{root,mixer,newStride:true,useStrideSkin:on=>skins.push(on),
    actions:{idle:action('idle'),attack:action('attack')},
    gaits:{walk:{action:action('walk'),stride:1.505,offset:0},run:{action:action('run'),stride:3.745,offset:0}}});
  actor.playLocomotion(1.7);
  assert.equal(actor.current,actor.gaits.walk.action);
  mixer.update(.23);
  const phase=actor.current.time;
  actor.playLocomotion(8.6);
  assert.equal(actor.current,actor.gaits.run.action);
  assert.ok(Math.abs(actor.current.time-phase)<1e-6);
  assert.equal(actor.current.timeScale,8.6/3.745);
  actor.play('attack');
  assert.equal(actor.current,actor.actions.attack);
  actor.playLocomotion(1);
  actor.playLocomotion(0);
  assert.equal(actor.current,actor.actions.idle);
  assert.deepEqual(skins,[1,1,0,1,0]);
  actor.transition=new PoseTransition(T,mixer,[...Object.values(actor.actions),actor.gaits.walk.action,actor.gaits.run.action]);
  actor.playLocomotion(8.6);
  actor.update(.15);
  actor.play('attack');
  actor.update(0);
  assert.equal(skins.at(-1),1);
  actor.update(.019);
  assert.ok(Math.abs(skins.at(-1)-.5)<1e-5);
  actor.update(.019);
  assert.equal(skins.at(-1),0);
  actor.playLocomotion(8.6);
  actor.update(.15);
  actor.playLocomotion(0);
  actor.update(.016);
  assert.equal(skins.at(-1),1);
  actor.playLocomotion(8.6);
  actor.update(.1);
  assert.equal(skins.at(-1),1);
  actor.playLocomotion(0);
  actor.update(.1);
  assert.equal(skins.at(-1),0);
});

test('both production and unlocked entry use the approved stride without a preview flag', () => {
  for (const search of ['', '?dev=all&previewStage=all', '?motion=new', '?gait=next']) {
    assert.equal(usePlayerStride(search),true,search);
  }
  for (const search of ['?gait=old','?gait=current','?motion=old','?motion=old&gait=next']) {
    assert.equal(usePlayerStride(search),false,search);
  }
});
