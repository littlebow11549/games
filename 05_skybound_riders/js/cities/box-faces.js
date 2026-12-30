import {BoxGeometry,BufferAttribute} from '../../vendor/three/three.module.js';

// One outward-facing side per opposing pair. In the perspective pass only
// one can face the eye. The shader rotates the matching positive face
// half a turn to select its negative twin, preserving winding and UVs.
// cameraPosition also tracks the water pass and a flight under a bridge.
export function boxFaces(){
  const box=new BoxGeometry(1,1,1);
  const n=box.attributes.normal;
  const indices=box.index.array.filter(i=>n.getX(i)+n.getY(i)+n.getZ(i)>0);
  box.setIndex(new BufferAttribute(indices,1));
  box.clearGroups();
  return box;
}
