// node enemy-chase.cjs <game URL> <new output dir> [reference telemetry.json]
// Serve 02_brave_guy/ normally. CHROME_PATH and FFMPEG select the executables.
// Set TELEMETRY_ONLY=1 for a fast simulation probe without screenshots or encoding.
// For a control replay pass the original telemetry. Only the player receives input.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

const [gameUrl, out, referencePath] = process.argv.slice(2);
if (!gameUrl || !out) throw Error('Expected game URL, new output directory, and optional reference telemetry');
const reference = referencePath && JSON.parse(fs.readFileSync(referencePath, 'utf8'));
const fps = 30, frameCount = 291;
const recordVideo = process.env.TELEMETRY_ONLY !== '1';
if (reference) {
  assert.equal(reference.stage, '1-3');
  assert.equal(reference.size, 1.4);
  assert.equal(reference.fps, fps);
  assert.equal(reference.frames.length, frameCount);
}

function setUpCapture(inputs) {
  const g = window.__game, h = g.hero;
  __dev.warp(-5.7, 13.7);
  let clock = performance.now();
  const tick = () => window.qaFrame(clock += 1000 / 60);
  for (let i = 0; i < 48; i++) tick();

  // Select a large variant from normal spawns. No enemy state or transforms are set afterwards.
  let e;
  for (let i = 0; i < 100; i++) {
    e = g.spawnEnemy('jiasen', h.pos.clone().set(-5.6, 0, 9.2));
    if (e.size === 1.4) break;
    __dev.walkTest();
  }
  if (e.size !== 1.4) throw Error('Large Jiasen did not spawn');
  for (let i = 0; i < 26; i++) tick();

  const v = e.visual, root = v.root;
  const mesh = root.getObjectByProperty('isSkinnedMesh', true);
  if (!mesh) throw Error('Jiasen GLB did not load');
  // Jiasen has ankles but no toe bones. These fixed, strongly foot-weighted
  // vertices are at the front and rear of the shoe sole on the production mesh.
  const samples = {left: {ankle:'L_Foot',toe:14078,heel:12419}, right:{ankle:'R_Foot',toe:721,heel:2411}};
  const vec = () => h.pos.clone().set(0, 0, 0);
  const vertexWorld = i => mesh.localToWorld(mesh.getVertexPosition(i, vec()));
  const {skinIndex, skinWeight} = mesh.geometry.attributes;
  const footSamples = {};
  for (const [side, s] of Object.entries(samples)) {
    const joint = mesh.skeleton.bones.findIndex(b => b.name === s.ankle);
    footSamples[side] = {ankle:s.ankle};
    for (const k of ['toe', 'heel']) {
      const i = s[k];
      let weight = 0;
      for (let c = 0; c < 4; c++) if (skinIndex.getComponent(i,c) === joint) weight += skinWeight.getComponent(i,c);
      if (weight < .75) throw Error('Shoe no longer matches the reference mesh: ' + side + ' ' + k);
      footSamples[side][k] = {mesh:mesh.name,meshIndex:0,vertex:i,weight,initialLocal:root.worldToLocal(vertexWorld(i)).toArray()};
    }
  }

  const waypoints = [[-5.45,15.5],[-3.45,18.55],[-.55,21.25],[2.05,23.1],[4.45,23.85]];
  let waypoint = 0, down = false;
  function routeInput() {
    while (waypoint < waypoints.length) {
      const [x,z] = waypoints[waypoint], dx = x-h.pos.x, dz = z-h.pos.z, d = Math.hypot(dx,dz);
      if (d < .15) { waypoint++; continue; }
      const gain = e.def.speed * 1.04 / (7*d);
      return [dx*gain,dz*gain];
    }
    return [0,0];
  }
  function moveStick(x, y) {
    const base = document.getElementById('stick-base'), b = base.getBoundingClientRect();
    const cx = b.x+b.width/2, cy = b.y+b.height/2;
    function event(type, clientX, clientY) {
      return new PointerEvent(type,{pointerType:'mouse',pointerId:15,clientX,clientY,button:0,
        buttons:type==='pointerup'?0:1,bubbles:true,cancelable:true});
    }
    if (!x && !y) {
      if (down) window.dispatchEvent(event('pointerup',cx,cy));
      down = false;
      return;
    }
    if (!down) { base.dispatchEvent(event('pointerdown',cx,cy)); down=true; }
    window.dispatchEvent(event('pointermove',cx+x*48,cy+y*48));
  }
  const width = innerWidth, height = innerHeight;
  const round = a => a.map(x => +x.toFixed(7));
  function point(p) {
    const ndc = p.clone().project(g.camera);
    return {world:round(p.toArray()),screen:round([(ndc.x*.5+.5)*width,(.5-ndc.y*.5)*height])};
  }
  window.qaSample = i => {
    const input = inputs ? inputs[i] : routeInput();
    moveStick(...input);
    tick(); tick();
    const feet = {};
    for (const [side,s] of Object.entries(samples)) feet[side] = {
      ankle:point(mesh.skeleton.getBoneByName(s.ankle).getWorldPosition(vec())),
      toe:point(vertexWorld(s.toe)), heel:point(vertexWorld(s.heel)),
    };
    // The simulation and the rendered mesh are two independent observations.
    // Height selects possible contacts without using horizontal slip as a criterion.
    const floorTolerance = .01 * e.def.height * e.size;
    const nearFloor = {};
    for (const [side,sole] of Object.entries(feet)) {
      nearFloor[side] = ['toe','heel'].filter(k => {
        const restingHeight = footSamples[side][k].initialLocal[1]*e.size;
        return sole[k].world[1]-restingHeight <= floorTolerance;
      });
    }
    const controller = v.footing;
    const footing = !controller ? null : {phase:controller.phase,stance:controller.stance,
      legs:controller.legs.map(leg=>({bone:leg.foot.name,offset:leg.offset,planted:leg.planted}))};
    const cm = g.camera, action = v.current;
    return {frame:i,time:i/30,gameTime:g.game.time,
      hero:{...point(h.pos),yaw:h.yaw,clip:h.visual.current?.getClip().name,state:h.state,hp:h.hp},input,
      enemy:{...point(e.pos),root:point(root.getWorldPosition(vec())),yaw:e.yaw,visualYaw:root.rotation.y,
        ai:e.state,struck:e.struck,stateTime:e.t,visualState:v.state,clip:action?.getClip().name,
        clipTime:action?.time,clipDuration:action?.getClip().duration,clipRate:action?.getEffectiveTimeScale(),feet,nearFloor,footing},
      camera:{zoom:cm.zoom,fov:cm.fov,viewProjection:cm.projectionMatrix.clone().multiply(cm.matrixWorldInverse).toArray()},
      clearSight:g.maze.lineClear(h.pos,e.pos,.2),playerStopped:!input[0]&&!input[1]};
  };
  return {fps:30,simulationHz:60,stage:'1-3',enemyKind:e.kind,size:e.size,enemySpeed:e.def.speed,
    heroStart:h.pos.toArray(),enemyStart:e.pos.toArray(),playerWaypoints:waypoints,footSamples,
    viewport:{css:[width,height],pixel:[width,height],projection:'Column-major Three.js clip matrix; upper-left origin in native video pixels.'},
    sampling:'Fixed skinned shoe vertices and ankle bone origins after two 1/60 s game ticks per video frame. nearFloor lists each endpoint within 1% of standing height above its initial rest clearance; it does not infer static friction. footing reports the controller markers independently.',
    setup:'Only initial stage, single natural large enemy and spawn positions selected. Chase, attack and camera are driven by the game.'};
}

async function capture() {
  fs.mkdirSync(out, {recursive:true});
  if (fs.existsSync(path.join(out,'enemy-chase.mp4')) || fs.existsSync(path.join(out,'enemy-chase-telemetry.json'))) throw Error('Output already exists');
  const jpgs = fs.mkdtempSync(path.join(os.tmpdir(),'brave-chase-frames-'));
  const browser = await chromium.launch({executablePath:process.env.CHROME_PATH,
    args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const page = await browser.newPage({viewport:{width:360,height:640},hasTouch:true,deviceScaleFactor:2});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      const nativeRAF = requestAnimationFrame.bind(window);
      window.requestAnimationFrame = cb => {
        if (window.qaHoldFrames && cb.name === 'frame') { window.qaFrame = cb; return 0; }
        return nativeRAF(cb);
      };
    });
    const url = new URL(gameUrl); url.searchParams.set('dev','all');
    await page.goto(url.href,{waitUntil:'domcontentloaded'});
    const f = await (await page.waitForSelector('#game-frame')).contentFrame();
    const wait = fn => f.waitForFunction(fn,null,{timeout:150000});
    await wait(() => window.__dev && __game.game.phase === 'ready');
    await f.evaluate(() => __dev.start('1-3','brave'));
    await wait(() => { __dev.skipDialog(); return __game.game.phase === 'playing'; });
    await f.evaluate(() => { __dev.walkTest(); window.qaHoldFrames = true; });
    await wait(() => window.qaFrame);
    const meta = await f.evaluate(setUpCapture, reference?.frames.map(r => r.input));
    assert.deepEqual(meta.viewport.pixel,[360,640]);
    const frames = [];
    for (let i = 0; i < frameCount; i++) {
      frames.push(await f.evaluate(i => qaSample(i),i));
      if (recordVideo) await page.screenshot({path:path.join(jpgs,String(i).padStart(4,'0')+'.jpg'),type:'jpeg',quality:91,scale:'css'});
    }
    assert.deepEqual(errors,[]);
    const events = {stateChanges:frames.filter((r,i) => !i || r.enemy.ai!==frames[i-1].enemy.ai).map(r=>[r.frame,r.enemy.ai]),
      firstHit:frames.find(r=>r.enemy.struck)?.frame,heroStopsInput:frames.find(r=>r.playerStopped)?.frame};
    assert.ok(events.firstHit!==undefined && events.stateChanges.some(([,s])=>s==='recover'),'Incomplete natural attack');
    const ff = process.env.FFMPEG || 'ffmpeg';
    if (recordVideo) execFileSync(ff,['-v','error','-framerate',String(fps),'-i',path.join(jpgs,'%04d.jpg'),'-an','-c:v',
      process.env.H264_ENCODER||'libx264','-b:v','6800k','-pix_fmt','yuv420p','-movflags','+faststart',path.join(out,'enemy-chase.mp4')]);
    fs.writeFileSync(path.join(out,'enemy-chase-telemetry.json'),JSON.stringify({...meta,build:process.env.BUILD_ID||null,errors,events,frames}));
    console.log(events);
  } finally { await browser.close(); fs.rmSync(jpgs,{recursive:true,force:true}); }
}
capture().catch(err=>{console.error(err);process.exitCode=1;});
