import './register.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { NumberArt } from '../../js/combat/number-art.js';
const { Party } = await import('../../js/combat/party.js');

test('治療字樣按有效回復合計，滿血、離場與倒地不顯示', () => {
  const art = new NumberArt(), active = {alive:true,hp:96,maxHp:100};
  const party = {active, g:{fx:{numberArt:art}, diff:{healMul:1}, bless:{healMul:()=>1}}};
  const heal = (h,amount) => Party.prototype.heal.call(party,h,amount);
  for (let i=0;i<8;i++) heal(active,.25);
  heal(active,20);
  assert.equal(active.hp,100);
  assert.equal(art.takeHealing(.2,active),0);
  assert.equal(art.takeHealing(.25,active),4);
  heal(active,5);
  const other = {alive:true,hp:1,maxHp:10}; heal(other,5);
  assert.equal(other.hp,6);
  assert.equal(art.takeHealing(1,active),0);
  active.hp=85; heal(active,5);
  assert.equal(art.takeHealing(.5,other),0);
  heal(active,5); active.alive=false;
  assert.equal(art.takeHealing(.5,active),0);
});
