import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';
import {routePurchase} from './purchase-routes.mjs';

test('registry purchase routes commit one approval per order and isolate device receipts',async () => {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('./purchase-schema.sql',import.meta.url),'utf8'));
  const db = {
    prepare(sql) {
      return {bind(...args) {
        return {sql,args,all:()=>({results:sqlite.prepare(sql).all(...args)})};
      }};
    },
    batch(statements) {
      sqlite.exec('BEGIN IMMEDIATE');
      try {
        const results = statements.map(statement => {
          if (statement.sql.startsWith('SELECT')) return statement.all();
          const result = sqlite.prepare(statement.sql).run(...statement.args);
          return {meta:{changes:result.changes}};
        });
        sqlite.exec('COMMIT');
        return results;
      } catch (e) { sqlite.exec('ROLLBACK');throw e; }
    }
  };
  const uid='SJ-0000000000000001',other='SJ-0000000000000002';
  const opts={db,resolveDevice:r=>{
    const value=r.headers.get('Authorization');
    return value==='deviceA' ? {public_uid:uid} : value==='deviceB' ? {public_uid:other} : null;
  },resolveGm:r=>['issuer','viewer'].includes(r.headers.get('Authorization')) ?
    {role:r.headers.get('Authorization'),actor:'test-operator'} : null};
  const me='/player/v1/me/purchases',gm='/v1/gm/purchases';
  async function call(path,auth,body) {
    const response=await routePurchase(new Request('https://example.test'+path,{
      headers:{Authorization:auth},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined
    }),opts);
    return [response.status,await response.json()];
  }
  const order={request_id:crypto.randomUUID(),pack_id:'chest'};
  const [created,{purchase}]=await call(me,'deviceA',order);
  assert.equal(created,201);assert.equal(purchase.amount,1600);
  assert.equal((await call(me,'deviceA',order))[1].purchase.id,purchase.id);
  assert.equal((await call(me,'deviceA',{...order,pack_id:'box'}))[0],409);
  assert.equal((await call(me,'deviceA',{...order,amount:99999}))[0],422);
  assert.equal((await call(me+'/approved?after=0','deviceA'))[1].purchases.length,0);
  assert.equal((await call(gm,'deviceA'))[0],401);
  assert.equal((await call(gm+'/approve','viewer',{id:purchase.id}))[0],403);
  assert.equal((await call(gm,'viewer'))[1].purchases[0].public_uid,uid);
  const second=(await call(me,'deviceA',{request_id:crypto.randomUUID(),pack_id:'pouch'}))[1].purchase;
  for (const id of [purchase.id,purchase.id,second.id]) assert.equal((await call(gm+'/approve','issuer',{id}))[0],200);
  assert.deepEqual((await call(me+'/approved?after=0','deviceA'))[1].purchases.map(r=>[r.sequence,r.amount]),[[1,1600],[2,160]]);
  assert.deepEqual((await call(me+'/approved?after=1','deviceA'))[1].purchases.map(r=>r.sequence),[2]);
  assert.equal((await call(me+'/approved','deviceB'))[1].purchases.length,0);
  assert.equal((await call(gm+'?limit=1','issuer'))[1].has_more,true);
  assert.equal((await call(gm+'?limit=1&offset=1','issuer'))[1].has_more,false);
  assert.equal((await call(gm+'?limit=0','issuer'))[0],422);
  sqlite.close();
});
