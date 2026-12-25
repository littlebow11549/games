import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, prune } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
const [src,out,ratio,error]=process.argv.slice(2)
await MeshoptSimplifier.ready
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
const d=await io.read(src)
const p=d.getRoot().listMeshes()[0].listPrimitives()[0]
console.log('before',p.getIndices().getCount()/3)
await d.transform(weld(), simplify({simplifier:MeshoptSimplifier,ratio:+ratio,error:+error,lockBorder:false}),prune())
console.log('after',p.getIndices().getCount()/3)
await io.write(out,d)
