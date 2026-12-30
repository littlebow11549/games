// Compare the separate hand-modelled scene coordinates to the decoded grids.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {sites} from '../../js/cities/landmarks/sites.js';

const root = new URL('../../',import.meta.url);
const {cities} = JSON.parse(readFileSync(new URL('assets/records/geodata.json',root),'utf8'));
for (const city of cities) {
  const [lon,lat] = city.origin_lon_lat;
  const [dx,dz] = city.metres_per_degree;
  for (const file of Object.values(city.files)) {
    const raw = readFileSync(new URL(file.path,root));
    assert.equal(raw.byteLength,file.bytes);
    assert.equal(createHash('sha256').update(raw).digest('hex'),file.sha256,file.path);
  }
  const data = gunzipSync(readFileSync(new URL(city.files[city.id].path,root)));
  const n = data.readUInt16LE(4), half = data.readUInt16LE(6);
  let max = 0;
  const points = sites[city.id];
  assert(points.length >= 8);
  for (const {key,kind,x,z,lon:e,lat:f} of points) {
    const delta = Math.hypot(x-(e-lon)*dx,z-(lat-f)*dz);
    max = Math.max(max,delta);
    assert(delta < .25, key+' failed projection, delta '+delta);
    assert(Math.max(Math.abs(x),Math.abs(z)) < half);
    const i = Math.floor((x/half+1)*n/2), j = Math.floor((z/half+1)*n/2);
    const cover = data[16+j*n+i];
    if (kind==='water') assert.equal(cover,0,key+' not on water');
    if (['tower','station','sign','observatory','theater','stadium'].includes(kind)) {
      assert.notEqual(cover,0,key+' not on land');
    }
  }
  console.log(city.id,points.length,'sites, max projection delta',max.toFixed(3),'m');
}
