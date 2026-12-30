import { carvedScene } from './scene-carving.js';
import { auditOn, auditTiles, isAuditTile } from './scene-audit.js';
// Material masters are independent of gameplay masks. Composite each deck once,
// below its original inlays, tracks and room-specific warnings.
import * as THREE from 'three';
import { terrainOn, artOn, studioOn } from '../core/config.js';
import { project } from './maze-surfaces.js';

const sky = ['jade-floor','worn-floor','night-floor','starchart','gilt-bronze','column','wall-frieze'];
export const surfaces = {
  '3-1':['sky-steel','cedar','thunder-jade'], '3-2':['thunder-jade','cedar'], '4-1':['mine-schist','forge-plate'],
  '4-2':['forge-plate'], '5-1':sky, '5-2':[...sky,'scale-red'], '6-1':['lake-enamel'],
};
export function texturePath(name) {
  if (isAuditTile(name)) return 'review/ew-audit/materials/'+name+'.webp';
  if (name.startsWith('ar107-')) return 'assets/runtime/pic/terrain-ar107-v2/'+name+'.webp';
  if (name === 'heavens') return 'assets/runtime/pic/terrain-v2/ew5_sky.webp';
  const zone = name === 'lake-enamel' ? 6 : sky.includes(name) || name === 'scale-red' ? 5 :
    name === 'mine-schist' || name === 'forge-plate' ? 4 : 3;
  return 'assets/runtime/pic/terrain-v1/ew' + zone + '_tex_' + name + '.webp';
}
const loaded = new Map();
export const auditSource = name => loaded.get(name);
let generation = 0, legacyRoomDepth = 0;
// Formal AR107: prior release is an explicit rollback; batch 2 adds only its named decks.
const sceneMode=()=>typeof location==='undefined'?null:new URLSearchParams(location.search).get('scene');
export const ar107Batch2On=()=>typeof location!=='undefined'&&(sceneMode()==='ar107-batch2'||(!new URLSearchParams(location.search).has('scene')&&[null,'old'].includes(new URLSearchParams(location.search).get('terrain'))));
export const ar107FormalTerrain = () => typeof location!=='undefined'&&(ar107Batch2On()||sceneMode()==='ar107-prior');
const extraRooms={'3-2':['drumhall','balcony'],'4-1':['shaft','lift'],'4-2':['arena','forge']};
export const ar107TargetRoom=(id,room,first)=>room===first||(ar107Batch2On()&&(extraRooms[id]||[]).includes(room));

export function withTerrainRoom(on,fn){if(on)legacyRoomDepth++;try{return fn();}finally{if(on)legacyRoomDepth--;}}
export function surface(name) { return (name.startsWith('ar107-') || terrainOn() || legacyRoomDepth>0) ? loaded.get(name) : undefined; }
export async function prepareSurfaces(id) {
  const token=++generation, extra={'3-2':'ar107-indigo','4-1':'ar107-schist','4-2':'ar107-iron'}[id];
  const formal=ar107FormalTerrain()&&!!extra, explicit=typeof location!=='undefined'&&new URLSearchParams(location.search).get('scene')==='ar107-v2';
  const detail=auditOn()||carvedScene();
  if (!terrainOn()&&!formal&&!explicit&&!detail){loaded.clear();return;}
  const names=(terrainOn()||formal)?[...(surfaces[id]||[])]:[];
  if(extra&&(formal||explicit))names.push(extra);
  if (detail) for (const key of auditTiles(id)) if (!names.includes(key)) names.push(key);
  if ((artOn() && names.includes('jade-floor')) || (studioOn() && id.startsWith('3-'))) names.push('heavens');
  for (const name of loaded.keys()) if (!names.includes(name)) loaded.delete(name);
  // Bound concurrent full-size decodes. Only one district's working set survives.
  const pending = names.filter(name => !loaded.has(name));
  async function next() {
    while (pending.length && token === generation) {
      const name = pending.shift();
      try {
        const image = new Image();
        image.src = texturePath(name) + '?v=' + globalThis.EW.VERSION;
        await image.decode();
        if (generation !== token) return;
        // A plate spans ~90 CSS px. Keep 256 texels per plate, even on a phone.
        const canvas = document.createElement('canvas');
        canvas.width = 1024; canvas.height = name === 'wall-frieze' ? 256 : 1024;
        if (name === 'heavens') { canvas.width = image.naturalWidth; canvas.height = image.naturalHeight; }
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(image,0,0,canvas.width,canvas.height);
        loaded.set(name,canvas);
      } catch (err) {
        console.warn('Using original surface for ' + name,err);
      }
    }
  }
  await Promise.all([next(),next()]);
}

export function tile(c, name, x, y, w, h, col, row, opacity) {
  const image = surface(name);
  if (!image) return;
  const q = image.width / 4;
  c.save(); c.globalAlpha = opacity;
  c.drawImage(image, (col & 3)*q, (row & 3)*q, q, q, x, y, w, h);
  c.restore();
}
export function grain(c, name, w, h, size, opacity, blend = "source-over") {
  const image = surface(name);
  if (!image) return;
  c.save();
  c.globalAlpha = opacity;
  c.globalCompositeOperation = blend;
  c.scale(size/image.width,size/image.height);
  c.fillStyle = c.createPattern(image,'repeat');
  c.fillRect(0,0,w*image.width/size,h*image.height/size);
  c.restore();
}
export function chart(c,x,y,radius,opacity) {
  const image = surface('starchart');
  if (!image) return;
  c.save();
  c.beginPath(); c.arc(x,y,radius,0,Math.PI*2); c.clip();
  c.globalAlpha = opacity;
  const half = radius*1.028;
  c.drawImage(image,x-half,y-half,half*2,half*2);
  c.restore();
}

// Existing stage owner disposes these maps with its geometry. World-sized
// details on merged scenery, native cylindrical UVs on columns and scales.
export function clad(keep,material,name,repeatX,repeatY,projected=false) {
  const canvas=surface(name);
  if (!canvas) return material;
  const map=keep(new THREE.CanvasTexture(canvas));
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(repeatX,repeatY);
  map.anisotropy=4;
  material.map=map;
  if(projected) material.onBeforeCompile=project;
  return material;
}

// Octahedron-local coordinates keep the reflected facets attached as the
// crystal turns. Use the existing emissive colour for the two day/night cues.
export function cutCrystal(material) {
  if (!surface('starchart')) return;
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 jewel;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n jewel = position;');
    shader.fragmentShader = 'varying vec3 jewel;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', [
      'vec3 b=abs(jewel);',
      'float edge=min(b.x,min(b.y,b.z));',
      'float ridges=1.-smoothstep(.004,.034,edge);',
      'float cut=b.x-b.z*.38+b.y*.19;',
      'float ray=.35+.42*step(.27,cut)+.24*step(.54,b.y+.5*b.z);',
      'float ice=1.-smoothstep(.004,.024,abs(cut-.27));',
      'float flash=pow(max(0.,1.-abs(b.x-b.z+.18*b.y)),14.);',
      'vec3 tint=normalize(emissive+vec3(.002));',
      'vec3 body=mix(tint*tint*.32,tint*1.25,ray*.75+.17*jewel.y);',
      'outgoingLight=mix(body,outgoingLight,.14)+vec3(.68,.91,1.)*(ridges*.95+ice*.47+flash*.65);',
      '#include <opaque_fragment>',
    ].join('\n'));
  };
}
