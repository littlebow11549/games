// Tells the player what the carried item is, what the button will do and where it will land.
// Looks and words only: ranges are read from ITEMS, so the ground mark always equals the real hit area.
import * as THREE from '../vendor/three/three.module.min.js';

// verb: the word on the button. how: one line on the card. [zh, en, ja]
export const GUIDE = Object.freeze({
  toss: { verb: ['撒出去', 'Throw', 'ばらまく'], how: ['往前撒成一片，打中的敵人會變慢。', 'Scatters forward and slows whoever it hits.', '前方に広がり、当たった敵が鈍足になる。'], used: ['撒出去！', 'Throw!', 'ばらまけ！'] },
  bomb: { verb: ['丟炸彈', 'Bomb', '爆弾'], how: ['一秒後爆炸，炸飛圈內的敵人，還會焦慮扣血。', 'Blows up a second later. Survivors get anxious and lose health.', '1秒後に爆発。生き残った敵は不安で体力が減る。'], used: ['快閃，要炸了！', 'Fire in the hole!', '爆発するぞ！'] },
  roll: { verb: ['滾出去', 'Roll', 'ころがす'], how: ['直線滾出去把敵人撞暈，碰到牆會彈回來。', 'Rolls straight, leaves enemies dizzy and bounces off walls.', 'まっすぐ転がって敵をめまいにする。壁で跳ね返る。'], used: ['滾出去！', 'Roll out!', 'ころがれ！'] },
  slip: { verb: ['灑地上', 'Spill', 'こぼす'], how: ['灑在前面的地上，踩到的敵人會滑倒，爬起來也變慢。', 'Enemies slip on it and stay slow after getting up.', '踏んだ敵は転び、起きても鈍足になる。'], used: ['小心地滑！', 'Wet floor!', '足もと注意！'] },
  decoy: { verb: ['當誘餌', 'Decoy', 'おとり'], how: ['引開敵人，四秒後爆開，被騙的會破防，更好打。', 'Draws enemies away, then bursts and leaves them exposed.', '敵を引きつけ、4秒後に破裂。敵が無防備になる。'], used: ['換你顧著！', 'Hold them off!', 'あとは任せた！'] },
  heal: { verb: ['補血', 'Heal', 'かいふく'], how: ['使用後立刻補回四分之一的血。', 'Restores a quarter of your health right away.', '使うと体力が4分の1回復する。'], used: ['活過來了！', 'Much better!', '生き返った！'] },
});
// What each of them says when using one. [zh, en, ja]
export const VOICE = Object.freeze({
  angel: { toss: ['自己對獎！', 'Check your card!', '自分で確かめな！'], bomb: ['驚不驚喜？', 'Surprise!', 'びっくりした？'], roll: ['讓開，彩球沒長眼！', 'Move it!', 'どいて！'], slip: ['看路啦！', 'Watch your step!', '足もと見な！'], decoy: ['去那邊排隊。', 'Queue over there.', 'あっちに並んで。'], heal: ['我自己的，不分你。', 'Mine. Not sharing.', '私のよ。あげない。'] },
  nightmare: { toss: ['我不生氣，我只是失望。', 'Not angry. Disappointed.', '怒ってない、失望しただけ。'], bomb: ['上次那件事……', 'About last time...', 'あの時のことだけど…'], roll: ['這些都給你背！', 'You carry it!', '全部背負って！'], slip: ['喝了就會想開。', 'Drink up. Let it go.', '飲めば楽になるよ。'], decoy: ['都是為你好。', 'For your own good.', '君のためだよ。'], heal: ['我也想好好睡。', 'I want to sleep, too.', '僕だって眠りたい。'] },
});
const WORDS = {
  food: ['補血', 'Heal', '回復'], whole: ['血還是滿的', 'Health is full', '体力は満タン'], later: ['受傷再用，別浪費。', 'Save it for when you are hurt.', 'ケガをしてから使おう。'],
  item: ['道具', 'Item', 'アイテム'],
  tap: ['點這顆使用', 'Tap to use', 'タップで使う'], key: ['按 G 使用', 'Press G to use', 'Gキーで使う'],
  none: ['還沒有道具', 'No item yet', 'アイテムなし'],
  find: ['打倒敵人有時會掉，走過去就會撿起來。', 'Enemies sometimes drop one. Walk over it to pick it up.', '敵がときどき落とす。近づくと拾える。'],
  full: ['先用掉手上的道具', 'Use the one you have first', '先に手持ちを使おう'],
};
const CYAN = 0x5ff2e0, HOLD = 4, REMIND = 2.5;
/** The marked area per kind, in metres. */
export function markOf(kind, d) {
  if (kind === 'heal') return null;
  if (kind === 'toss') return { shape: 'fan', radius: d.range, spread: d.spread };
  if (kind === 'roll') return { shape: 'lane', width: d.width * 2, length: 9, from: .8 };
  return { shape: 'circle', radius: kind === 'slip' ? d.radius * .85 : d.radius, ahead: d.ahead };
}

const paint = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const mat = (o) => new THREE.MeshBasicMaterial({ color: CYAN, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, ...o });
const flat = (geo, m, y) => { const x = new THREE.Mesh(geo, m); x.rotation.x = -Math.PI / 2; x.position.y = y; x.renderOrder = 2; return x; };

/** Ground mark for one kind; local +z is where the hero aims. */
function buildMark(kind, d) {
  const root = new THREE.Group(), m = markOf(kind, d), fill = mat({ opacity: .16 }), ink = mat({ color: 0x0b2a2c, opacity: .55 }), rim = mat({ opacity: .95 });
  if (m.shape === 'fan') {
    const a = -Math.PI / 2 - m.spread / 2, ring = (r0, r1) => new THREE.RingGeometry(r0, r1, 40, 1, a, m.spread);
    root.add(flat(ring(.7, m.radius), fill, .05), flat(ring(m.radius - .26, m.radius + .06), ink, .055), flat(ring(m.radius - .2, m.radius), rim, .06));
    for (const s of [-1, 1]) { const e = flat(new THREE.PlaneGeometry(.12, m.radius - .7), rim, .06), g = new THREE.Group(); e.position.z = (m.radius + .7) / 2; g.rotation.y = s * m.spread / 2; g.add(e); root.add(g); }
  } else if (m.shape === 'lane') {
    const map = paint(64, 128, (g) => { g.strokeStyle = '#fff'; g.lineWidth = 13; g.lineJoin = 'miter'; g.beginPath(); g.moveTo(10, 82); g.lineTo(32, 48); g.lineTo(54, 82); g.stroke(); }); map.wrapT = THREE.RepeatWrapping;
    const lane = new THREE.Group(), bed = flat(new THREE.PlaneGeometry(m.width, 1), fill, .05), arrows = flat(new THREE.PlaneGeometry(m.width, 1), mat({ map, opacity: .95 }), .06); bed.rotation.z = arrows.rotation.z = Math.PI;
    lane.add(bed, arrows); for (const s of [-1, 1]) { const e = flat(new THREE.PlaneGeometry(.1, 1), rim, .06); e.position.x = s * m.width / 2; lane.add(e); }
    for (const c of lane.children) c.position.z = .5; lane.position.z = m.from; root.add(lane); root.userData = { lane, map };
  } else {
    root.add(flat(new THREE.CircleGeometry(m.radius, 48), fill, .05), flat(new THREE.RingGeometry(m.radius - .24, m.radius + .05, 56), ink, .055), flat(new THREE.RingGeometry(m.radius - .18, m.radius, 56), rim, .06));
  }
  root.userData.fill = fill; root.userData.rim = rim; return root;
}

const FRAME = '<svg class="item-frame" viewBox="0 0 100 100" aria-hidden="true"><defs><pattern id="item-dots" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="2" cy="2" r="1.5"/></pattern></defs><path class="k" d="M22 2h56l20 20v56L78 98H22L2 78V22z"/><path class="c" d="M24 7h52l17 17v52L76 93H24L7 76V24z"/><path class="d" d="M27 15h46l12 12v46L73 85H27L15 73V27z"/><path class="h" d="M27 15h46l12 12v14L41 85H27L15 73V27z" fill="url(#item-dots)"/><path class="z" d="M60 7l16 0 17 17v9l-9-7-3 3-9-9-2 2z"/></svg>';
const BAG = '<svg class="item-bag" viewBox="0 0 64 64" aria-hidden="true"><rect x="21.3" y="7.7" width="21.4" height="12.6" rx="5"/><rect x="10.7" y="18.7" width="42.6" height="35.6" rx="7.7"/><path d="M11.3 29.3l12 8h17.4l12-8"/><rect x="27.7" y="34" width="8.6" height="8.3" rx="1.7"/></svg>';

// AR-116 artwork. It is switched on only once every picture has loaded, so a missing file leaves the drawn button.
const ART = 'assets/runtime/pic/ui/ar116-item/';
const loadArt = () => Promise.all(['button_ready', 'button_pressed', 'button_empty', 'glyph_empty', 'drop_tag'].map((n) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = `${ART}${n}_${n==='glyph_empty'?'v3':'v1'}.png`; })));

export function createItemGuide({ art = false, scene, items, specs, hero, tr, name, icons, known, learn, touch, still = () => false, say = () => {} }) {
  const say3 = (w) => tr(...w), btn = document.getElementById('btn-item'), verb = document.createElement('b'), card = document.createElement('div');
  document.documentElement.dataset.itemUi = 'new';
  verb.className = 'item-verb'; btn.insertAdjacentHTML('afterbegin', FRAME); btn.append(verb);
  card.id = 'item-card';  card.hidden = true; card.setAttribute('role', 'status'); card.innerHTML = '<b></b><span></span><em></em>'; document.getElementById('hud').append(card);
  let plate = null; const frame = new Image(); frame.src = 'assets/runtime/pic/ui/dialogue-v2/brave_guy_gui_item_card_v1.png'; // the card frame is ready before the first pickup
  if (art) loadArt().then((a) => { plate = a[4]; tagArts.clear(); document.documentElement.dataset.itemArt = 'new'; }).catch(() => {});
  let left = 0, held = null, shown = '', mark = null, markKind = null, since = 0, clock = 0, reminded = -9; const tagArts = new Map();
  const set = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  function show(title, body, foot, seconds) { set(card.children[0], title); set(card.children[1], body); set(card.children[2], foot); card.children[2].hidden = !foot; card.hidden = false; left = seconds; place(); }
  // The card sits beside its button, clear of the stick; a narrow phone puts it on top instead.
  function place() {
    const b = btn.getBoundingClientRect(), room = b.left - 20, above = room < 112, stick = document.getElementById('stick-base')?.getBoundingClientRect();
    // On a narrow upright phone the card stops short of the transform button.
    const change = document.querySelector('.act.transform')?.getBoundingClientRect(), tall = innerHeight > innerWidth && change?.width && change.left > b.left ? change.left - 14 : 999;
    card.classList.toggle('above', above); card.style.width = `${Math.round(above ? Math.min(210, innerWidth - 24, tall) : Math.min(196, room))}px`;
    if (above) { const w = card.offsetWidth, x = Math.max(8, Math.min(innerWidth - w - 8, innerWidth > innerHeight ? b.right - w : b.left + b.width / 2 - w / 2)); card.style.left = `${Math.round(x)}px`; card.style.top = `${Math.round(b.top - card.offsetHeight - 12)}px`; card.style.setProperty('--tip', `${Math.round(b.left + b.width / 2 - x)}px`); }
    else { card.style.left = `${Math.round(b.left - 12 - card.offsetWidth)}px`; const floor = stick?.height && stick.right > 8 && b.left > stick.left && b.left - 12 - card.offsetWidth < stick.right ? stick.top - 10 : innerHeight - 8, y = Math.max(8, Math.min(floor - card.offsetHeight, b.top + b.height / 2 - card.offsetHeight / 2)); card.style.top = `${Math.round(y)}px`; card.style.setProperty('--tip', `${Math.round(b.top + b.height / 2 - y)}px`); }
  }
  const lesson = () => { const g = GUIDE[held]; if (g) show(name(), say3(g.how), say3(touch() ? WORDS.tap : WORDS.key), known('item') ? HOLD : 9); };
  function ground(on) {
    if (mark && (!on || markKind !== held)) { scene.remove(mark); mark.traverse((o) => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose(); } }); mark = null; }
    if (!on || !markOf(held, specs[held])) return;
    if (!mark) { mark = buildMark(markKind = held, specs[held]); scene.add(mark); since = clock; }
    const d = markOf(held, specs[held]), spot = items.spot(d.ahead ?? (d.length ? d.from + d.length : 0)); if (!spot) return;
    if (d.shape === 'circle') mark.position.set(spot.at.x, 0, spot.at.z); else { mark.position.set(hero.pos.x, 0, hero.pos.z); mark.rotation.y = spot.yaw; }
    const u = mark.userData; if (u.lane) { const l = Math.max(.6, Math.hypot(spot.at.x - hero.pos.x, spot.at.z - hero.pos.z) - d.from); u.lane.scale.z = l; u.map.repeat.y = l / 1.5; if (!still()) u.map.offset.y = -(clock * 1.4 % 1); }
    const fresh = Math.max(0, 1 - (clock - since) / 1.6), beat = still() ? 0 : .5 + .5 * Math.sin(clock * 7); // bright on pickup, then calm
    u.fill.opacity = .13 + .2 * fresh * beat; u.rim.opacity = .7 + .3 * fresh;
  }
  return {
    frame,
    picked() { held = items.held; lesson(); },
    empty() { show(say3(WORDS.none), say3(WORDS.find), '', 3); },
    full() { if (clock - reminded < REMIND) return; reminded = clock; if (GUIDE[held]) show(say3(WORDS.full), say3(GUIDE[held].how), say3(touch() ? WORDS.tap : WORDS.key), 2.5); btn.classList.remove('nudge'); void btn.offsetWidth; btn.classList.add('nudge'); },
    used(kind) { learn('item'); card.hidden = true; say(say3((VOICE[items.who] || {})[kind] || GUIDE[kind].used)); },
    whole() { if (clock - reminded < REMIND) return; reminded = clock; show(say3(WORDS.whole), say3(WORDS.later), '', 2.5); },
    /** Floating "Item" plate for a drop, so it reads as something to pick up. */
    tag(kind) {
      const food = kind === 'heal', word = say3(food ? WORDS.food : WORDS.item); let tagArt = tagArts.get(word);
      if (!tagArt) { const plateArt = food ? null : plate, tint = food ? '#9dff7a' : '#5ff2e0'; tagArt = new THREE.SpriteMaterial({ depthTest: false, transparent: true, toneMapped: false, map: paint(plateArt ? 384 : 256, plateArt ? 192 : 128, (g) => {
        if (plateArt) { g.drawImage(plateArt, 0, 0); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 64px "Noto Sans TC","Noto Sans JP",sans-serif'; g.fillText(word, 192, 71, 262); return; }
        g.font = '900 50px "Noto Sans TC","Noto Sans JP",sans-serif'; const w = Math.min(236, g.measureText(word).width + 44), x = 128 - w / 2; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(x + 14, 8); g.lineTo(x + w, 8); g.lineTo(x + w - 14, 82); g.lineTo(146, 82); g.lineTo(128, 116); g.lineTo(110, 82); g.lineTo(x, 82); g.closePath();
        g.fillStyle = '#0b2a2c'; g.strokeStyle = '#111'; g.lineWidth = 14; g.stroke(); g.fill(); g.strokeStyle = tint; g.lineWidth = 6; g.stroke(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, 128, 47, 216); }) }); tagArts.set(word, tagArt); }
      const s = new THREE.Sprite(tagArt); s.scale.set(1.5, .75, 1); s.position.y = 2.15; s.renderOrder = 6; s.userData.shared = true; return s;
    },
    /** Every frame from the HUD. `on`: this stage has items; `play`: the player is in control. */
    update(dt, on, play, lang) {
      clock += dt; const was = held; held = on ? items.held : null;
      if (!held && was && left > HOLD) card.hidden = true;
      if (!card.hidden) { left -= dt; if (left <= 0 || !on) card.hidden = true; }
      card.classList.toggle('away', !play); ground(!!held && play);
      const key = `${held}|${lang}|${!!icons()}|${items.art}`; if (key === shown) return; const turned = shown.split('|')[1] !== lang; shown = key;
      const word = say3(held ? GUIDE[held].verb : WORDS.item); set(verb, word); verb.dataset.long = /[^\x00-\x7f]/.test(word) ? word.length : 0;
      btn.querySelector('span').innerHTML = held && icons() ? `<img src="${icons()[items.art]}" alt="">` : BAG;
      if (turned && held && !card.hidden) lesson();
    },
  };
}
