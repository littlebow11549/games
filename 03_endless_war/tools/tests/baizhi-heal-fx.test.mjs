import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
const { Party } = await import('../../js/combat/party.js');
test('Baizhi gold glints react only to actual on-screen healing, without changing HP gains', () => {
  const shown={hp:40,maxHp:75}, reserve={hp:40,maxHp:75};
  const rendered=[];
  const service={active:shown,g:{fx:{healedSpark:h=>rendered.push(h)}},heal(h,n){h.hp=Math.min(h.maxHp,h.hp+n);}};
  Party.prototype.healBaizhi.call(service,shown,5);
  Party.prototype.healBaizhi.call(service,reserve,5);
  Party.prototype.healBaizhi.call(service,shown,0);
  assert.equal(shown.hp,45);assert.equal(reserve.hp,45);assert.deepEqual(rendered,[shown]);
});
