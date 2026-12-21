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
const proof = createHash('sha256').update('star-journey:device:v1:' + legacyKey).digest('hex');
const legacyUid = 'SJ-' + proof.slice(0, 16).toUpperCase();
for (const file of (await readdir(join(checkout, 'drizzle'))).filter(f => f.endsWith('.sql')).sort()) {
  sql.exec(await readFile(join(checkout, 'drizzle', file), 'utf8'));
  // Emulate an existing R3 record before the R4 schema and cutover migrations run.
  if (file === '0000_devices.sql') {
    const stored = createHash('sha256').update(proof).digest('hex');
    sql.prepare('INSERT INTO devices(uid,proof_hash) VALUES(?,?)').run(legacyUid, stored);
  }
}
if (!sql.prepare('SELECT active FROM r4_season').get().active) {
  sql.exec(await readFile(join(checkout, 'activation/r4.sql'), 'utf8'));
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
