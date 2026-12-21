// Loopback-only integration harness for the sibling account Worker.
// node r4-test-worker.mjs /path/to/worker-checkout
import {readFile, readdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const checkout = resolve(process.argv[2]);
const {default:worker} = await import(pathToFileURL(join(checkout, 'worker.mjs')));
const sql = new DatabaseSync(':memory:');
sql.exec('PRAGMA foreign_keys = ON');
const legacyKey = Buffer.alloc(32, 0x3a).toString('base64url');
const oldR4Uid = 'SJ-1234ABCDEF001234';
const oldR4Key = Buffer.alloc(32, 0x4a).toString('base64url');
const oldR5Uid = 'SJ-5678ABCDEF005678';
const oldR5Key = Buffer.alloc(32, 0x5a).toString('base64url');
const hash = value=>createHash('sha256').update(value).digest('hex');
const oldR4Proof = hash(hash('star-journey:device:v1:' + oldR4Key));
const oldR5Proof = hash(hash('star-journey:device:v1:' + oldR5Key));
const proof = createHash('sha256').update('star-journey:device:v1:' + legacyKey).digest('hex');
const legacyUid = 'SJ-' + proof.slice(0, 16).toUpperCase();
for (const file of (await readdir(join(checkout, 'drizzle'))).filter(f => f.endsWith('.sql')).sort()) {
  // Exercise the staging state even when testing the packaged activation release.
  if (file === '0010_activate_r6.sql') continue;
  sql.exec(await readFile(join(checkout, 'drizzle', file), 'utf8'));
  // Emulate an existing R3 record before the R4 schema and cutover migrations run.
  if (file === '0000_devices.sql') {
    const stored = createHash('sha256').update(proof).digest('hex');
    sql.prepare('INSERT INTO devices(uid,proof_hash) VALUES(?,?)').run(legacyUid, stored);
  }
  if (file === '0006_activate_r4.sql') {
    // Populate the outgoing season before its freeze so the check cannot pass on an empty DB.
    sql.prepare('INSERT INTO r4_accounts (uid,reward_rank,writer_hash,version) VALUES(?,1,?,1)').run(oldR4Uid,oldR4Proof);
    sql.prepare('INSERT INTO r4_members VALUES(?,?)').run(oldR4Proof,oldR4Uid);
    sql.prepare('INSERT INTO r4_pair_codes(uid,digest,expires) VALUES(?,?,?)').run(oldR4Uid,hash('retired test code'),Date.now()+60000);
    sql.prepare('INSERT INTO r4_save_chunks VALUES(?,0,?)').run(oldR4Uid,Buffer.from(JSON.stringify({season:'r4',stones:71011})).toString('base64'));
  }
  if (file === '0008_activate_r5.sql') {
    sql.prepare('INSERT INTO r5_accounts (uid,reward_rank,writer_hash,version) VALUES(?,1,?,1)').run(oldR5Uid,oldR5Proof);
    sql.prepare('INSERT INTO r5_members VALUES(?,?)').run(oldR5Proof,oldR5Uid);
    sql.prepare('INSERT INTO r5_pair_codes(uid,digest,expires) VALUES(?,?,?)').run(oldR5Uid,hash('old R5 invitation'),Date.now()+60000);
    sql.prepare('INSERT INTO r5_save_chunks VALUES(?,0,?)').run(oldR5Uid,Buffer.from(JSON.stringify({season:'r5',stones:71011})).toString('base64'));
  }
}
assert.equal(sql.prepare('SELECT uid FROM r4_retired_devices').get().uid, legacyUid);
function prepared(query, values = []) {
  const statement = sql.prepare(query);
  return {
    bind: (...args) => prepared(query, args),
    first: (column) => {
      const row = statement.get(...values);
      return (column ? row?.[column] : row) ?? null;
    },
    run: () => ({success:true, meta:statement.run(...values), results:[]}),
    all: () => ({success:true, results:statement.all(...values)}),
    execute() { return statement.columns().length ? this.all() : this.run(); }
  };
}

const db = {
  prepare: prepared,
  batch(queries) {
    sql.exec('BEGIN');
    try {
      const result = queries.map(query => query.execute());
      sql.exec('COMMIT');
      return result;
    } catch (error) {
      sql.exec('ROLLBACK');
      throw error;
    }
  }
};

assert.equal(sql.prepare('SELECT active FROM r6_season').get().active, 0);
assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM r5_members').get().n, 1);
assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM r6_accounts').get().n, 0);
const status=await worker.fetch(new Request('http://127.0.0.1/player/v1/season'),{DB:db});
const stage=await status.json();
assert.equal(stage.season,'r6');
assert.equal(stage.active,false);
assert.equal(stage.rewards_claimed,0);
assert.equal(stage.rewards_total,10);
const freshKey = Buffer.alloc(32, 0x6a).toString('base64url');
for (const deviceKey of [oldR5Key, freshKey]) {
  const attempt=await worker.fetch(new Request('http://127.0.0.1/player/v1/accounts/register',{
    method:'POST',headers:{'Content-Type':'application/json','X-Journey-Season':'r6','Authorization':'Bearer '+deviceKey},
    body:JSON.stringify({season:'r6'})
  }),{DB:db});
  assert.equal(attempt.status,409);
  assert.equal((await attempt.json()).error_code,'season_inactive');
}
assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM r6_accounts').get().n,0);
sql.exec(await readFile(join(checkout,'activation/r6.sql'),'utf8'));
for(const table of ['r5_accounts','r5_members','r5_pair_codes','r5_save_chunks','r6_accounts']) {
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM '+table).get().n,0,table);
}
assert.ok(sql.prepare('SELECT 1 FROM r6_retired_keys WHERE proof_hash=?').get(oldR5Proof));
assert.ok(sql.prepare('SELECT 1 FROM r6_retired_uids WHERE uid=?').get(oldR5Uid));

const server = createServer(async (req, res) => {
  try {
    const data = [];
    for await (const chunk of req) data.push(chunk);
    const request = new Request('http://' + req.headers.host + req.url, {
      method:req.method, headers:req.headers, body:data.length ? Buffer.concat(data) : undefined
    });
    const response = await worker.fetch(request, {DB:db});
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error(error.message);
    res.writeHead(500).end();
  }
});
server.listen(0, '127.0.0.1', () => console.log(server.address().port));
