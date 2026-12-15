// Mount on the existing registry after its Origin/OPTIONS checks. Supply its
// authenticated device and GM resolvers; only the trusted return value identifies the caller.
import {STONE_PACKS} from '../../js/shop.js';
const amounts = new Map(STONE_PACKS.map(pack => [pack.id,pack.stones]));
const playerPath = '/player/v1/me/purchases';
const gmPath = '/v1/gm/purchases';
const fields = 'id,public_uid,pack_id,amount,status,sequence,created_at,approved_at';
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const headers = {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};

const json = (data,status=200) => Response.json(data,{status,headers});
const error = (code,status) => json({error_code:code},status);
function integer(params,key,fallback,max) {
  const values = params.getAll(key);
  if (!values.length) return fallback;
  if (values.length !== 1 || !/^\d{1,16}$/.test(values[0])) return null;
  const n = Number(values[0]);
  return Number.isSafeInteger(n) && n <= max ? n : null;
}

async function readFields(request,expected) {
  let body;
  try { body = await request.json(); } catch { return null; }
  return body && typeof body === 'object' && !Array.isArray(body) &&
    Object.keys(body).length === expected.length && expected.every(key => typeof body[key] === 'string') ? body : null;
}

export async function routePurchase(request,{db,resolveDevice,resolveGm}) {
  const {pathname:path,searchParams:params} = new URL(request.url);
  const player = path === playerPath || path === playerPath+'/approved';
  const gm = path === gmPath || path === gmPath+'/approve';
  if (!player && !gm) return null;
  const method = path === playerPath || path === gmPath+'/approve' ? 'POST' : 'GET';
  if (request.method !== method) return error('method_not_allowed',405);
  const actor = await (player ? resolveDevice(request) : resolveGm(request));
  if (!actor) return error('authentication_required',401);
  if (player && !/^SJ-[0-9A-F]{16}$/.test(actor.public_uid)) return error('registered_device_required',403);
  if (gm && (!actor.actor || !['viewer','issuer'].includes(actor.role) || (method === 'POST' && actor.role !== 'issuer')))
    return error('forbidden',403);

  // First-primary also keeps reads after an idempotent retry consistent on D1 with read replication.
  const sql = db.withSession ? db.withSession('first-primary') : db;
  if (path === playerPath) {
    const body = await readFields(request,['request_id','pack_id']);
    if (!body || !uuid.test(body.request_id) || !amounts.has(body.pack_id)) return error('invalid_purchase',422);
    const key = body.request_id.toLowerCase();
    const insert = sql.prepare('INSERT INTO star_purchases(id,public_uid,request_id,pack_id,amount,created_at) VALUES(?,?,?,?,?,?) ON CONFLICT(public_uid,request_id) DO NOTHING')
      .bind(crypto.randomUUID(),actor.public_uid,key,body.pack_id,amounts.get(body.pack_id),new Date().toISOString());
    const lookup = sql.prepare('SELECT '+fields+' FROM star_purchases WHERE public_uid=? AND request_id=?').bind(actor.public_uid,key);
    const [write,read] = await sql.batch([insert,lookup]);
    const purchase = read.results[0];
    if (purchase.pack_id !== body.pack_id) return error('purchase_request_conflict',409);
    return json({purchase},write.meta.changes ? 201 : 200);
  }
  if (path === gmPath+'/approve') {
    const body = await readFields(request,['id']);
    if (!body || !uuid.test(body.id)) return error('invalid_purchase_id',422);
    const update = sql.prepare(`UPDATE star_purchases AS target SET status='approved',approved_at=?,approved_by=?,
      sequence=(SELECT COALESCE(MAX(prior.sequence),0)+1 FROM star_purchases AS prior WHERE prior.public_uid=target.public_uid)
      WHERE target.id=? AND target.status='pending'`).bind(new Date().toISOString(),actor.actor,body.id);
    const lookup = sql.prepare('SELECT '+fields+' FROM star_purchases WHERE id=?').bind(body.id);
    const [,read] = await sql.batch([update,lookup]);
    return read.results.length ? json({purchase:read.results[0]}) : error('purchase_not_found',404);
  }
  if (player) {
    const after = integer(params,'after',0,Number.MAX_SAFE_INTEGER);
    if (after === null) return error('invalid_after',422);
    const {results} = await sql.prepare("SELECT id,pack_id,amount,sequence FROM star_purchases WHERE public_uid=? AND status='approved' AND sequence>? ORDER BY sequence LIMIT 51").bind(actor.public_uid,after).all();
    return json({purchases:results.slice(0,50),has_more:results.length>50});
  }
  const limit = integer(params,'limit',50,100);
  const offset = integer(params,'offset',0,Number.MAX_SAFE_INTEGER);
  if (!limit || offset === null) return error('invalid_pagination',422);
  const {results} = await sql.prepare(`SELECT ${fields} FROM star_purchases ORDER BY
    CASE WHEN status='pending' THEN 0 ELSE 1 END,
    CASE WHEN status='pending' THEN created_at END ASC, approved_at DESC, id ASC LIMIT ? OFFSET ?`).bind(limit+1,offset).all();
  return json({purchases:results.slice(0,limit),has_more:results.length>limit});
}
