import {readFileSync} from 'node:fs';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';

const root = new URL('../', import.meta.url);
export const {models} = JSON.parse(readFileSync(new URL('assets/manifest.json', root)));

// The GLB's embedded skeleton and animations can be sampled in Node without decoding its textures.
export async function loadRig(path) {
  const glb = readFileSync(new URL(path, root)), jsonLength = glb.readUInt32LE(12);
  const scene = JSON.parse(glb.subarray(20, 20 + jsonLength));
  delete scene.materials;
  delete scene.images;
  delete scene.textures;
  for (const mesh of scene.meshes) for (const primitive of mesh.primitives) delete primitive.material;
  glb.fill(0x20, 20, 20 + jsonLength);
  glb.write(JSON.stringify(scene), 20, jsonLength);
  return new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '');
}
