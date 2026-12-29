import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three/three.module.min.js';
import {wrapAngle,stickToWorld,followRate,framing,clearArm,createFollowCamera} from '../js/new-view/follow-camera.js';
import {screenBearing,unseenThreats,markSpot} from '../js/new-view/edge-threats.js';
import {dressFx,fxSamples} from '../js/new-view/campus-fx.js';
import {Fx} from '../js/fx.js';

const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} ~ ${b}`);
const still={x:0,y:0,len:0};
const stick=(x,y)=>({x,y,len:Math.hypot(x,y)});

test('up on the stick always walks away from the camera and keeps its strength',()=>{
  for(const h of [Math.PI,0,1.2,-2.7])for(const k of [1,.4]){
    const up=stickToWorld(stick(0,-k),h);near(up.x,Math.sin(h)*k);near(up.y,Math.cos(h)*k);near(up.len,k);
    const right=stickToWorld(stick(k,0),h);near(right.x*Math.sin(h)+right.y*Math.cos(h),0);near(Math.hypot(right.x,right.y),k);
  }
  const north=stickToWorld(stick(1,0),Math.PI);near(north.x,1); // facing north, right is east as in the old view
});
test('a sideways stick turns the view, pulling back never does, fighting slows it',()=>{
  assert.equal(followRate(still,false),0);
  assert.ok(followRate(stick(1,0),false)<0&&followRate(stick(-1,0),false)>0);
  near(followRate(stick(0,1),false),0);near(followRate(stick(.1,.99),false),0);
  assert.ok(Math.abs(followRate(stick(1,0),true))<Math.abs(followRate(stick(1,0),false)));
});
test('the camera arm stops in front of a building and the camera is never inside it',()=>{
  const wall=[-5,2,5,4,11];
  assert.equal(clearArm([],{x:0,y:1.6,z:0},{x:0,y:4,z:9}),1);
  assert.ok(clearArm([wall],{x:0,y:1.6,z:0},{x:0,y:4,z:9})<.23);
  const cam=createFollowCamera({blocks:[wall],bounds:[-50,-50,50,50]});
  let v;for(let i=0;i<120;i++)v=cam.update(1/60,{hero:{x:0,z:0},mv:still,aspect:.46});
  assert.ok(v.position.z<2,'camera stays on the hero side of the wall');
});
test('locking on turns towards the target, a tall guardian pushes the camera back',()=>{
  const cam=createFollowCamera({bounds:[-50,-50,50,50]});
  for(let i=0;i<240;i++)cam.update(1/60,{hero:{x:0,z:0},mv:still,target:{x:8,z:0},aspect:1});
  assert.ok(Math.abs(wrapAngle(Math.PI/2-cam.heading))<.36);
  const reach=tall=>{const c=createFollowCamera({bounds:[-50,-50,50,50]});let v;for(let i=0;i<240;i++)v=c.update(1/60,{hero:{x:0,z:0},mv:still,tall,aspect:1});return [v.position.z,v.look.y];};
  const [z0,y0]=reach(0),[z1,y1]=reach(4.6);assert.ok(z1>z0+1.5&&y1>y0+.5);
  assert.ok(framing(.46).fov>framing(1.8).fov);
});
test('the drag turn is finite and a reset returns to the entry heading',()=>{
  const cam=createFollowCamera({});cam.reset({x:0,z:0});cam.look(120,390);
  for(let i=0;i<60;i++)cam.update(1/60,{hero:{x:0,z:0},mv:still});
  const h=cam.heading;assert.ok(Math.abs(wrapAngle(h-Math.PI))>.5);
  cam.update(1/60,{hero:{x:0,z:0},mv:still});near(cam.heading,h,1e-3);
  cam.reset({x:0,z:0});near(cam.heading,Math.PI);
});
test('edge marks name only unseen attackers, on the right side, one per side',()=>{
  near(screenBearing(1,0,Math.PI),Math.PI/2);near(screenBearing(0,-1,Math.PI),0);near(Math.abs(screenBearing(0,1,Math.PI)),Math.PI);
  const e=(x,z,o={})=>({pos:{x,z},state:'windup',struck:false,def:{},...o});
  const list=[e(0,5),e(.4,6),e(6,0),e(0,-4),e(-6,0,{state:'idle'}),e(-6,1,{struck:true}),e(-5,0,{state:'dead'}),e(0,40)];
  const out=unseenThreats(list,{x:0,z:0},Math.PI,x=>x.pos.z<-1);
  assert.deepEqual(out.map(t=>+t.angle.toFixed(1)).map(Math.abs),[3.1,1.6]);
  assert.equal(unseenThreats([e(-5,0,{state:'idle',cast:{},def:{boss:true}})],{x:0,z:0},Math.PI,()=>false)[0].boss,true);
  for(const [w,h] of [[320,568],[390,844],[844,390],[1440,900]])for(let a=-3.1;a<3.2;a+=.3){
    const p=markSpot(a,w,h);assert.ok(p.x>=30&&p.x<=w-30&&p.y>h*.2&&p.y<h*.82,`${w}x${h} ${a}`);
  }
});
test('new effects draw through the same calls, stay capped and hand the originals back',()=>{
  const scene=new T.Scene(),fx=new Fx(scene),names=['slash','hitSpark','telegraph','laneTelegraph','releaseWave','ring','trail','dome','pillar'];
  const undo=dressFx(fx),p=new T.Vector3(1,0,2);
  fx.slash(p,0,2,2);fx.telegraph(p,2.5,1);fx.laneTelegraph(p,new T.Vector3(5,0,2),1,0xff0000,1);fx.ring(p,1,3);fx.trail(p,new T.Vector3(5,0,2),1);fx.pillar(p,1,4);
  for(let i=0;i<40;i++){fx.hitSpark(p);fx.releaseWave(p,3);fx.dome(p,3);}
  assert.ok(fx.items.length<=6+16+6+4);
  assert.equal(fx.items.find(i=>i.obj.userData.warning).obj.userData.warning.radius,2.5,'the drawn warning keeps the radius that hits');
  assert.equal(fx.laneTelegraph(p,p,1,0,1),null);
  for(let i=0;i<90;i++)fx.update(1/30);
  assert.equal(fx.items.length,0);assert.equal(scene.children.length,0);
  undo();for(const n of names)assert.equal(fx[n],Fx.prototype[n],n);
  assert.ok(fxSamples().children.length>=12);
});

const { EYE_THEMES, EYE_STAGES } = await import('../js/new-view/eye-themes.js');
const { traceOutline } = await import('../js/new-view/outline.js');
const eyeFs = await import('node:fs');
const eyeArt = new URL('../assets/runtime/stage-art/', import.meta.url);

test('every campaign stage after 1-1 has an eye-level theme and all its models exist', () => {
  const ids = eyeFs.readdirSync(new URL('routes/', eyeArt)).filter(id => /^\d-\d$/.test(id) && id !== '1-1').sort();
  assert.deepEqual([...EYE_STAGES].sort(), ids);
  for (const [id, t] of Object.entries(EYE_THEMES)) {
    for (const p of [...(t.decor || []), ...(t.islands || []), ...(t.props || [])]) {
      const base = p.glb.match(/^(night-tripo|eye-props)\//) ? '' : 'cinematic/';
      assert.ok(eyeFs.existsSync(new URL(base + p.glb, eyeArt)), `${id}: ${p.glb}`);
    }
    for (const f of t.campus || []) assert.ok(eyeFs.existsSync(new URL(`campus-view/${f}.glb`, eyeArt)), `${id}: ${f}`);
    assert.ok(!!t.room !== !!t.trees, `${id} is either a room or an open yard`);
  }
});

test('floor marks keep away from the red and orange of attack warnings', () => {
  for (const [id, t] of Object.entries(EYE_THEMES)) {
    if (!t.mark) continue;
    const [r, g, b] = [1, 3, 5].map(i => parseInt(t.mark.color.slice(i, i + 2), 16));
    assert.ok(r <= Math.max(g, b) * 1.25, `${id} floor mark ${t.mark.color} reads as a warning`);
  }
});

test('the outline tracer finds one outer edge and the hole inside it', () => {
  const blocked = (x, z) => Math.max(Math.abs(x), Math.abs(z)) > 8 || Math.hypot(x, z) < 2;
  const rings = traceOutline(blocked, [-10, -10, 10, 10], .4);
  assert.equal(rings.length, 2);
  assert.equal(rings[0].hole, false);
  assert.equal(rings[1].hole, true);
});

test('a fixed view ignores the stick and a locked target, but still turns by hand and follows the hero',()=>{
  const cam=createFollowCamera({}),hero={x:0,z:0},side=stick(1,0);cam.reset(hero);const h0=cam.heading;let v;
  for(let i=0;i<60;i++)v=cam.update(1/30,{hero:{x:i*.1,z:0},mv:side,target:{x:9,z:0},fixed:true});
  near(cam.heading,h0);assert.ok(v.look.x>4,'the camera still travels with him');
  cam.look(60,390);for(let i=0;i<30;i++)cam.update(1/30,{hero,mv:still,fixed:true});assert.ok(Math.abs(wrapAngle(cam.heading-h0))>.3);
  const h1=cam.heading;for(let i=0;i<30;i++)cam.update(1/30,{hero,mv:side});assert.ok(Math.abs(wrapAngle(cam.heading-h1))>.3,'following again once released');
});
