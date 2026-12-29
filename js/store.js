/* v2.55 (architecture review S8/S10): the ONE door to the database, as js/platform.js is to the device.
   Every read and write of Firestore goes through here, so the data's shape can change (S8: the list as many
   records) and a native app can swap the storage, without touching the screens. It takes the Firestore module
   and the db in storeInit, and imports nothing.
   v2.58 (S8 step 2): items as records. A split list keeps each item as its own record, lists/{code}/items/{id}; col()
   names that collection, listenAll() follows it, putMany() writes many records in batches (400 a batch) and canSplit()
   says whether this Firestore can do it at all (a stub without collection() keeps every list in one record). */
let _fs = null, _db = null;

export function storeInit(fs, db){ _fs = fs; _db = db; }
/* v3.73: when Firestore meets an error it does not expect, its client stops for good ("INTERNAL ASSERTION FAILED"): every later
   read and write throws. storeAlive() asks it, storeStop() lets it go, and storeInit() with a new one carries on. */
export function isAssertion(e){ return /INTERNAL ASSERTION FAILED/.test(String((e && e.message) || e || "")); }
export function storeAlive(){ if(!storeReady() || !has("onSnapshotsInSync")) return true;
  try{ const off = _fs.onSnapshotsInSync(_db, () => {}); if(typeof off === "function") off(); return true; }catch(e){ return !isAssertion(e); } }
export function storeStop(){ const d = _db; _db = null; if(!d || !has("terminate")) return;
  try{ Promise.resolve(_fs.terminate(d)).catch(() => {}); }catch(e){} }   // a stopped client refuses even this; it is let go all the same
export function storeReady(){ return !!(_fs && _db); }
export function ref(...path){ return storeReady() ? _fs.doc(_db, ...path) : null; }
export function listen(r, onSnap, onErr, opts){
  if(!r) return () => {};
  try{ return opts ? _fs.onSnapshot(r, opts, onSnap, onErr) : _fs.onSnapshot(r, onSnap, onErr); }
  catch(e){ if(onErr) onErr(e); return () => {}; } }
export function put(r, data, merge){
  if(!r) return Promise.reject(new Error("store not ready"));
  return merge ? _fs.setDoc(r, data, { merge:true }) : _fs.setDoc(r, data); }
export function putField(r, k, v){ return r ? _fs.setDoc(r, { [k]:v }, { mergeFields:[k] }) : Promise.reject(new Error("store not ready")); }   // v4.11: that field alone, whole
export function has(name){ return !!(_fs && typeof _fs[name] === "function"); }
export function del(r){ return (r && has("deleteDoc")) ? _fs.deleteDoc(r) : Promise.reject(new Error("no deleteDoc")); }   // v3.18: deleting a record (the account's, users/{uid})
/* read a record at the server and change it in one step: fn(data or null) gives what to merge into it, or null for nothing. → the record as it then is.
   Never answers from the phone's copy, and never waits in a queue: with no signal it fails. gone(): the value that removes a field in a merge. */
export function tx(r, fn){ return _fs.runTransaction(_db, async t => { const s = await t.get(r), d = s.exists() ? s.data() : null, part = fn(d);
  if(part) t.set(r, part, { merge:true }); return part ? merged(d, part) : d; }); }
/* likes and dislikes: a sum and this account's own vote change in one step, the sum by exactly what the vote moved (firebase/firestore.rules checks it). → the sums */
export function tally(sum, vote, next){ return _fs.runTransaction(_db, async t => { const a = await t.get(sum), b = await t.get(vote), o = a.exists() ? a.data() : {}, w = b.exists() ? b.data() : {}, out = {};
  for(const k in next) out[k] = (o[k] || 0) + next[k] - (w[k] || 0); t.set(sum, out); t.set(vote, next); return out; }); }
/* the records of a collection with these ids (thirty at most), from the server: a Map of those that exist */
export async function many(name, ids){ if(!storeReady() || !has("getDocs")) return new Map();
  const s = await _fs.getDocs(_fs.query(_fs.collection(_db, name), _fs.where(_fs.documentId(), "in", ids), _fs.limit(30))); return new Map(s.docs.map(d => [d.id, d.data()])); }
/* read some records and write some in one step, at the server: fn([data or null, …]) gives [[ref, data, merge?], …]. now(): the server's own time, as a value to write */
export function steps(refs, fn){ return _fs.runTransaction(_db, async t => { const had = []; for(const r of refs){ const d = await t.get(r); had.push(d.exists() ? d.data() : null); } (fn(had) || []).forEach(([r, x, merge]) => merge ? t.set(r, x, { merge:true }) : t.set(r, x)); }); }
export function now(){ return _fs.serverTimestamp(); }
/* everyone's comments of a recipe that are shown (s is -1 on a hidden one), the most liked first */
export async function top(n, ...path){ const s = await _fs.getDocs(_fs.query(_fs.collection(_db, ...path), _fs.where("s", ">=", 0), _fs.orderBy("s", "desc"), _fs.limit(n))); return s.docs; }
export async function few(n, ...path){ const s = await _fs.getDocs(_fs.query(_fs.collection(_db, ...path), _fs.limit(n))); return s.docs.map(d => [d.id, d.data()]); }
export async function read(r){ const s = await _fs.getDocFromServer(r); return s.exists() ? s.data() : null; }
export function gone(){ return has("deleteField") ? _fs.deleteField() : false; }
function merged(a, b){ const o = Object.assign({}, a || {}); for(const k in b){ const v = b[k]; if(v && typeof v === "object" && Object.getPrototypeOf(v) === Object.prototype) o[k] = merged(o[k], v);
  else if(v && typeof v === "object" && !Array.isArray(v)) delete o[k]; else o[k] = v; } return o; }
export function canSplit(){ return storeReady() && typeof _fs.collection === "function"; }
export function col(...path){ return canSplit() ? _fs.collection(_db, ...path) : null; }
export function listenAll(c, onSnap, onErr, opts){
  if(!c) return () => {};
  try{ return opts ? _fs.onSnapshot(c, opts, onSnap, onErr) : _fs.onSnapshot(c, onSnap, onErr); }
  catch(e){ if(onErr) onErr(e); return () => {}; } }
export function putMany(writes){
  if(!writes || !writes.length) return Promise.resolve();
  if(writes.some(w => !w || !w.ref)) return Promise.reject(new Error("store not ready"));
  if(typeof _fs.writeBatch === "function"){
    const promises = [];
    for(let i = 0; i < writes.length; i += 400){
      const chunk = writes.slice(i, i + 400), b = _fs.writeBatch(_db);
      chunk.forEach(w => b.set(w.ref, w.data)); promises.push(b.commit()); }
    return Promise.all(promises); }
  return Promise.all(writes.map(w => _fs.setDoc(w.ref, w.data))); }
