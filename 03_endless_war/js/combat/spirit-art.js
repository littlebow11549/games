// AR-041 review art. All movement and combat are still driven by the simulation.
import * as THREE from 'three';

const base = new URL('../../assets/runtime/fx/spirits/', import.meta.url);
const assetURL = file => {
  const url = new URL(file, base);
  url.search = new URL(import.meta.url).search;
  return url.href;
};

// Texture transforms are immutable per cell. Simultaneous enemies of the same type
// can show different frames, while Three shares one source image per page.
class SpiritPages {
  constructor() { this.loader = new THREE.TextureLoader(); this.entries = new Map(); }

  open(id) {
    let entry = this.entries.get(id);
    if (!entry) {
      entry = { id, users: 0, pages: new Map() };
      this.entries.set(id, entry);
    }
    entry.users++;
    return entry;
  }

  page(entry, file) {
    if (entry.pages.has(file)) return entry.pages.get(file);
    entry.pages.set(file, null);
    this.loader.loadAsync(assetURL(file)).then(baseTexture => {
      if (!entry.users) { baseTexture.dispose(); return; }
      baseTexture.colorSpace = THREE.SRGBColorSpace;
      baseTexture.generateMipmaps = false;
      baseTexture.minFilter = THREE.LinearFilter;
      const cells = Array.from({length: 4}, (_, i) => {
        const texture = i ? baseTexture.clone() : baseTexture;
        texture.repeat.set(.5, .5);
        texture.offset.set((i % 2) * .5, i < 2 ? .5 : 0);
        return texture;
      });
      entry.pages.set(file, cells);
    }).catch(() => { /* The game remains playable if optional review art is unavailable. */ });
    return null;
  }

  close(entry) {
    if (--entry.users) return;
    for (const cells of entry.pages.values()) for (const texture of cells ?? []) texture.dispose();
    entry.pages.clear();
    this.entries.delete(entry.id);
  }
}

export class SpiritArt {
  constructor(game) {
    this.g = game;
    this.textures = new SpiritPages();
    this.actors = new Map();
    this.blessings = new Map(game.data.blessings.spirits.map(s => [s.id, s.spirit]));
    this.elites = new Map(game.data.enemies.elites.map(e => [e.id, e]));
    this.catalog = null;
    this.loading = false;
  }

  warm() {
    if (this.catalog || this.loading) return;
    this.loading = true;
    fetch(assetURL('index.json')).then(r => {
      if (!r.ok) throw Error(String(r.status));
      return r.json();
    }).then(index => { this.catalog = index; }).catch(() => {}).finally(() => { this.loading = false; });
  }

  remove(key) {
    const actor = this.actors.get(key);
    if (!actor) return;
    actor.sprite.removeFromParent();
    actor.sprite.material.dispose();
    this.textures.close(actor.entry);
    this.actors.delete(key);
  }

  clear() {
    for (const key of this.actors.keys()) this.remove(key);
  }

  actor(key, id) {
    const current = this.actors.get(key);
    if (current?.entry.id === id) return current;
    this.remove(key);
    if (!this.catalog?.[id]) return null;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      transparent: true, depthWrite: false, toneMapped: false,
    }));
    sprite.name = 'ReviewSpirit_' + id;
    sprite.visible = false;
    this.g.scene.add(sprite);
    const next = { sprite, entry: this.textures.open(id), castAt: -Infinity, winding: false, elapsed: 0, waiting: 0 };
    this.actors.set(key, next);
    const initial = this.catalog[id].idle ?? this.catalog[id].appear;
    for (const file of initial.pages) this.textures.page(next.entry, file);
    // Have the current teammate's skill ready before the player taps it. Enemy
    // skill pages are requested only after the corresponding windup begins.
    if (key === 'hero') for (const file of this.catalog[id].cast.pages) this.textures.page(next.entry, file);
    return next;
  }

  show(actor, state, time, x, y, z, scale) {
    const anim = this.catalog[actor.entry.id][state];
    if (!anim) return false;
    const frame = this.g.reduceMotion ? (state === 'appear' ? anim.frames - 1 : 0)
      : anim.loop ? Math.floor(time * anim.fps) % anim.frames : Math.min(anim.frames - 1, Math.floor(time * anim.fps));
    const page = this.textures.page(actor.entry, anim.pages[Math.floor(frame / 4)]);
    const sprite = actor.sprite;
    sprite.position.set(x, y, z);
    sprite.scale.setScalar(scale);
    if (!page) return false;
    if (!sprite.material.map) sprite.material.needsUpdate = true;
    sprite.material.map = page[frame % 4];
    sprite.userData.state = state;
    sprite.userData.frame = frame;
    sprite.visible = true;
    return true;
  }

  cast(hero) {
    const actor = this.actor('hero', hero.def.spirit?.id);
    if (actor) actor.castAt = this.g.time;
  }

  appear(card) {
    const ids = card.duo ? this.g.bless.duos.get(card.id)?.requires ?? [] : [card.spiritId];
    ids.forEach((id, i) => {
      const actor = this.actor('blessing' + i, this.blessings.get(id));
      if (!actor) return;
      const h = this.g.party.active;
      actor.apparition = { x: h.x + (ids.length === 1 ? 0 : (i - .5) * 1.8), z: h.z - .7 };
      actor.waiting = 0; actor.elapsed = 0;
    });
  }

  drawFollower(key, id, unit, height, scale, berserk = false) {
    const actor = this.actor(key, id);
    if (!actor) return null;
    const faceLeft = key === 'hero';
    const castTime = this.g.time - actor.castAt;
    const cast = this.catalog[id].cast;
    const casting = cast && castTime < cast.frames / cast.fps;
    const state = berserk ? 'overdrive' : casting ? 'cast' : 'idle';
    const time = state === 'cast' ? castTime : this.g.time;
    this.show(actor, state, time, unit.x + (faceLeft ? -.72 : .7), height, unit.z + .16, scale);
    return actor;
  }

  update(dt) {
    if (!this.catalog) return;
    const g = this.g, h = g.party.active, id = h.def.spirit?.id;
    const berserk = g.overdrive.berserk?.hero === h;
    const scale = berserk ? (h.def.spirit?.overdriveForm?.scale ?? 1.5) : 1;
    if (h.alive) this.drawFollower('hero', id, h, h.height * .8, 1.35 * scale, berserk);
    else this.remove('hero');

    for (const foe of g.foes) {
      const source = this.elites.get(foe.def.id);
      if (!source?.spirit || foe.dead) continue;
      const actor = this.actor(foe, source.spirit);
      if (!actor) continue;
      const winding = foe.state === 'windup' && foe.atk?.id === source.spiritMove?.id;
      if (winding && !actor.winding) {
        actor.castAt = g.time;
        for (const file of this.catalog[source.spirit].cast.pages) this.textures.page(actor.entry, file);
      }
      actor.winding = winding;
      this.drawFollower(foe, source.spirit, foe, foe.def.height * .86, 1.45);
    }

    for (const [key, actor] of this.actors) {
      if (typeof key === 'object' && (key.dead || !g.foes.includes(key))) { this.remove(key); continue; }
      if (!actor.apparition) continue;
      const {x, z} = actor.apparition;
      const state = this.catalog[actor.entry.id].appear;
      if (this.show(actor, 'appear', actor.elapsed, x, 1.7, z, 2.1)) actor.elapsed += dt;
      else actor.waiting += dt;
      if (actor.elapsed >= state.frames / state.fps + .2 || actor.waiting > 4) this.remove(key);
    }
  }
}
