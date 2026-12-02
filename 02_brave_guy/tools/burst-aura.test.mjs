import test from 'node:test';
import assert from 'node:assert/strict';

test('burst aura module loads',async()=>{
  const mod=await import('../js/burst-aura.js');
  assert.equal(typeof mod.makeBurstAura,'function');
  assert.equal(typeof mod.activeBurstRoster,'function');
});
