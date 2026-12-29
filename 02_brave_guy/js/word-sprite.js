// A hurtful word as a cut paper strip. tone: violet for the nightmare, orange for the dragon.
import * as THREE from '../vendor/three/three.module.min.js';
import {lang} from './i18n.js?v=20261227rush1';
const TONES={night:['#fff4ff','#dcb6ff','#a05bec','#bcff57','#29123d'],fire:['#fff6dc','#ffc27a','#f0672c','#ffe45c','#45140a']};
const textures=new Map();
function draw(text,tone){
  const [light,mid,deep,edge,ink]=TONES[tone],canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
  const c=canvas.getContext('2d');c.scale(1024/760,1024/760);c.lineJoin='round';
  c.beginPath();c.moveTo(26,24);c.lineTo(704,12);c.lineTo(748,88);c.lineTo(716,166);c.lineTo(44,178);c.lineTo(12,96);c.closePath();
  const fill=c.createLinearGradient(0,0,0,180);fill.addColorStop(0,light);fill.addColorStop(.5,mid);fill.addColorStop(1,deep);c.fillStyle=fill;c.fill();c.strokeStyle='#140b21';c.lineWidth=12;c.stroke();
  c.strokeStyle=edge;c.lineWidth=5;c.beginPath();c.moveTo(40,36);c.lineTo(694,25);c.stroke();
  const family=(lang==='ja'?'"BG JP",':'')+'"BG Black",sans-serif';c.font=`900 92px ${family}`;const size=Math.min(92,92*650/Math.max(1,c.measureText(text).width));
  c.font=`900 ${size}px ${family}`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink;c.fillText(text,380,98);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.userData.sharedPua=true;return map; // sharedPua: main.js leaves the picture to its last user
}
export function createWordSprite(text,tone='night'){
  const key=lang+tone+text;let entry=textures.get(key);if(!entry)textures.set(key,entry={map:draw(text,tone),refs:0});entry.refs++;
  const material=new THREE.SpriteMaterial({map:entry.map,depthWrite:false,toneMapped:false}),free=()=>{material.removeEventListener('dispose',free);if(--entry.refs===0){entry.map.dispose();textures.delete(key);}};
  material.addEventListener('dispose',free);const s=new THREE.Sprite(material);s.name='hurtful word';s.scale.set(4.8,1.2,1);s.userData.text=text;return s;
}
