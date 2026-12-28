/* The fake Firestore and sign-in of the suites about likes and comments (v402.js, v409.js). window.__srv holds its records (docs) and switches: nosocial: the list's
   likes and comments are not in the rules yet; pub: everyone's comments are; offline; busyOnce: the next n sums or comments are refused as when two
   people write at once; rest: how long between two comments. It keeps firebase/firestore.rules for those places: no counts what it refused. */
const FSTUB = `const S = window.__srv; S.subs = [];
class TS{ constructor(t){ this.t=t; } toMillis(){ return this.t; } toJSON(){ return { __ts:this.t }; } }   // a time of the server's, as the real one gives it back
const J = v => v===undefined ? undefined : JSON.parse(JSON.stringify(v)), DEL = new (class Gone{})();
export const initializeApp=()=>({}); export const getFirestore=()=>({}); export const initializeFirestore=()=>({});
export const persistentLocalCache=()=>({}); export const persistentMultipleTabManager=()=>({});
export const doc=(db,...p)=>({ kind:'doc', path:p.join('/') }); export const collection=(db,...p)=>({ kind:'col', path:p.join('/') }); export const deleteField=()=>DEL, serverTimestamp=()=>({ toJSON:()=>({ __ts:S.t }) });
const deny = () => Object.assign(new Error('Missing or insufficient permissions.'), { code:'permission-denied' });
const uid = () => { const u = window.__auth && window.__auth.currentUser; return u ? u.uid : ''; };
const member = c => { const a = S.docs['access/'+c]; return !!(uid() && a && a.acl && a.acl[uid()] === true); };
const canRead = p => { const s = p.split('/'); return s[0]==='access' ? !S.docs[p] || member(s[1]) : s[0]==='lists' ? (s[2]==='social' && S.nosocial ? false : member(s[1])) : s[2]==='comments' ? !!S.pub && !!uid() && (s.length===6 ? s[5]===uid() : !S.docs[p] || S.docs[p].s>=0 || S.docs[p].uid===uid() || boss()) : s[0]==='ratings' ? !!uid() && (s.length<3 || s[3]===uid())
  : s[0]==='admin' ? !!S.pub && s[1]===uid() : s[0]==='talkers' || s[0]==='banned' ? !!S.pub && (s[1]===uid() || boss()) : s[0]==='reports' ? !!S.pub && boss() : true; };
const boss = () => !!S.docs['admin/'+uid()];
const canWrite = (p, d) => { const s = p.split('/'); if(['ratings', 'talkers', 'reports', 'admin'].includes(s[0])) return false;   /* only together: runTransaction below */
  if(s[0]==='banned') return !!S.pub && boss();
  if(s[2]==='social') return !S.nosocial && member(s[1]) && d.uid===uid() && p.endsWith('__'+uid()); if(s[0]==='access'){ const a = S.docs[p]; if(!uid()) return false; if(!a || member(s[1])) return true;
    return Object.keys(d.acl||{}).join()===uid() && Object.keys(a.acl).length < 12 && ((a.openUntil||0) > Date.now() || (d.joinProof||{})[uid()] === a.joinKey); }
  if(s[0]==='lists'){ if(s.length===2 && ((d.members||[]).length > 4)) return false; return s.length===2 && !S.docs[p] ? true : member(s[1]); } return true; };
const mergeD=(a,b)=>{ const o=Object.assign({}, a||{}); for(const k of Object.keys(b||{})){ const v=b[k]; if(v===DEL) delete o[k]; else o[k]=(v && typeof v==='object' && !Array.isArray(v)) ? mergeD(o[k] && typeof o[k]==='object' ? o[k] : {}, v) : v; } return o; };
const sortD=v=>Array.isArray(v)?v.map(sortD):v&&typeof v==='object'?'__ts' in v?new TS(v.__ts):Object.fromEntries(Object.keys(v).sort().map(k=>[k,sortD(v[k])])):v;   // the real one gives keys back sorted
const docSnap=(p,old)=>{ const d=old||S.docs[p]; return { id:p.split('/').pop(), exists:()=>d!==undefined, data:()=>sortD(J(d)), metadata:{ hasPendingWrites:false, fromCache:!!old } }; };
const colSnap=p=>({ docs:Object.keys(S.docs).filter(k=>k.indexOf(p+'/')===0 && k.slice(p.length+1).indexOf('/')<0).map(k=>docSnap(k)), metadata:{ hasPendingWrites:false, fromCache:false } });
function tell(s){ if(!S.subs.includes(s)) return; if(!canRead(s.r.path)){ S.subs=S.subs.filter(x=>x!==s); if(s.er) s.er(deny()); return; } s.cb(s.r.kind==='doc' ? docSnap(s.r.path) : colSnap(s.r.path)); }
const fire=window.__fire=()=>S.subs.slice().forEach(s=>setTimeout(()=>tell(s), 0));
export function onSnapshot(r, a, b, c){ const s={ r, cb:typeof a==='function'?a:b, er:typeof a==='function'?b:c }; S.subs.push(s); S.asked=(S.asked||0)+1;
  const old=(S.old||{})[r.path]; if(old) setTimeout(()=>{ if(S.subs.includes(s)) s.cb(docSnap(r.path, old)); }, 0);
  setTimeout(()=>tell(s), old ? 120 : (S.slow||20)); return ()=>{ S.subs=S.subs.filter(x=>x!==s); }; }
function write(r, d, o){ if(!canWrite(r.path, d)){ S.no=(S.no||0)+1; throw deny(); } S.writes.push({ path:r.path, data:J(d) }); S.docs[r.path]=(o && o.merge) ? mergeD(S.docs[r.path], d) : J(d); }
export async function setDoc(r, d, o){ await 0; write(r, d, o); fire(); }
export async function runTransaction(db, fn){ if(S.offline) return new Promise(()=>{}); await new Promise(r=>setTimeout(r, 80)); const w=[]; const v=await fn({ get:async r=>{ if(!canRead(r.path)) throw deny(); return docSnap(r.path); }, set:(...x)=>w.push(x) }); if(w.some(([r])=>/^talkers|^reports|[/]comments[/]/.test(r.path))){ talk(w); return v; } if(w.some(([r])=>r.path.indexOf('ratings/')===0)){ sums(w); return v; } w.forEach(x=>write(...x)); if(w.length) fire(); return v; }
/* firebase/firestore.rules, ratings/{key}: the sum moves by exactly what the writer's own vote moved */
function sums(w){ const F=['u','d','s','a','b','c','e','f'], [a, v]=['ratings/','/votes/'].map((t,i)=>w.find(([r])=>i ? r.path.indexOf(t)>0 : r.path.split('/').length===2)), was=S.docs[v && v[0].path]||{}, old=S.docs[a && a[0].path]||{};
  if(S.busyOnce){ S.busyOnce--; throw deny(); }
  const bad=!a || !v || !uid() || v[0].path!==a[0].path+'/votes/'+uid() || !/^ratings\\/w-[a-z0-9]{10,40}$/.test(a[0].path) || F.some(k=>![0,1].includes(v[1][k]) || a[1][k]!==(old[k]||0)+v[1][k]-(was[k]||0)) || v[1].u+v[1].d>1 || Object.keys(a[1]).length!==8;
  if(bad){ S.no=(S.no||0)+1; throw deny(); } S.docs[a[0].path]=J(a[1]); S.docs[v[0].path]=J(v[1]); S.sent=(S.sent||0)+1; }
/* the same file, comments/{cid}, their likes, talkers and reports (S.pub: those rules are published). Rules first, then every write together */
const LINK = /https?:|www[.]|[a-z0-9-][.](com|net|org|xyz|info|shop|site|online)([^a-z]|$)/i, same = (a, b, k) => k.every(x => JSON.stringify(a[x]) === JSON.stringify(b[x]));
function talk(w){ S.t=Date.now(); const m=uid(), W=new Map(w.map(([r, d, o])=>[r.path, o && o.merge ? mergeD(S.docs[r.path], J(d)) : J(d)])), now=o=>o && o.__ts===S.t, no=x=>{ S.no=(S.no||0)+1; S.why=x; throw deny(); };
  if(S.busyOnce){ S.busyOnce--; throw deny(); } if(!S.pub || !m) no('closed');
  for(const [p, d] of W){ const s=p.split('/'), old=S.docs[p];
    if(s[0]==='talkers'){ if(s[1]!==m || d.ids.length>500 || !(now(d.at) && (!old || old.at.__ts+(S.rest===undefined ? 20000 : S.rest)<S.t) || old && d.at.__ts===old.at.__ts && d.ids.length<=old.ids.length)) no('talkers'); }
    else if(s[0]==='reports'){ const c='ratings/'+d.key+'/comments/'+d.cid; if(old || S.docs['banned/'+m] || s[1]!==d.key+'__'+d.cid+'__'+m || Object.keys(d).sort().join()!=='at,cid,key,t' || !now(d.at) || !W.get(c) || W.get(c).q!==S.docs[c].q+1) no('report'); }
    else if(s.length===6){ const c=s.slice(0, 4).join('/'); if(s[5]!==m || ![0, 1].includes(d.v) || !S.docs[c] || !W.get(c) || W.get(c).n!==S.docs[c].n+d.v-((old||{}).v||0)) no('like'); }
    else if(!old){ if(Object.keys(d).sort().join()!=='at,by,k,n,q,s,uid,x' || d.uid!==m || !d.by || d.by.length>30 || !d.x || d.x.length>600 || LINK.test(d.x) || LINK.test(d.by) || !now(d.at) || d.n || d.q || d.s || d.k!==false || S.docs['banned/'+m] || !/^ratings\\/w-[a-z0-9]{10,40}$/.test(s.slice(0, 2).join('/')) || !/^[a-z0-9]{8,24}$/.test(s[3]) || !W.get('talkers/'+m) || !now(W.get('talkers/'+m).at)) no('comment'); }
    else { const l=W.get(p+'/likes/'+m), was=(S.docs[p+'/likes/'+m]||{}).v||0, rep='reports/'+s[1]+'__'+s[3]+'__'+m;
      const liked=l && old.uid!==m && same(old, d, ['uid', 'by', 'x', 'at', 'q', 'k']) && d.n===old.n+l.v-was && d.s===(old.s<0 ? -1 : d.n);
      const told=W.get(rep) && old.uid!==m && !S.docs[rep] && same(old, d, ['uid', 'by', 'x', 'at', 'n', 'k']) && d.q===old.q+1 && d.s===(old.s<0 || d.q>=3 && !old.k ? -1 : old.s);
      const kept=boss() && same(old, d, ['uid', 'by', 'x', 'at', 'n']) && d.k===true && d.q===0 && d.s===old.n; if(!liked && !told && !kept) no('change'); } }
  for(const [p, d] of W) S.docs[p]=d; S.said=(S.said||0)+1; }
export const orderBy=(...x)=>x; export async function getDocFromServer(r){ if(S.offline) throw Object.assign(new Error('offline'), { code:'unavailable' }); await new Promise(r=>setTimeout(r, 20)); if(!canRead(r.path)) throw deny(); return docSnap(r.path); }
export async function deleteDoc(r){ await 0; { const s=r.path.split('/'), d=S.docs[r.path]; if(s[2]==='comments' && !(S.pub && d && (d.uid===uid() || boss())) || (s[0]==='reports' || s[0]==='banned') && !boss()){ S.no=(S.no||0)+1; S.why='delete '+r.path; throw deny(); } } S.gone=(S.gone||[]).concat(r.path); delete S.docs[r.path]; fire(); }
export const documentId=()=>'id', where=(...x)=>x, limit=n=>n, query=(c, ...x)=>x[0] && x[0][1]==='in' ? { path:c.path, ids:x[0][2] } : { path:c.path, w:x.find(y=>y[1]==='>='), n:x.find(y=>typeof y==='number') };
export async function getDocs(q){ if(S.offline) throw Object.assign(new Error('offline'), { code:'unavailable' }); if(!q.ids){ const c=/[/]comments$/.test(q.path); S.lists=(S.lists||0)+1; await new Promise(r=>setTimeout(r, 30)); if(!S.pub || !uid() || (c ? !(q.n<=40 && q.w && q.w[0]==='s' && q.w[2]>=0) : !boss())) throw deny();
  let L=colSnap(q.path).docs; if(c) L=L.filter(d=>d.data().s>=0).sort((a, b)=>b.data().s-a.data().s || (b.id>a.id ? 1 : -1)); return { docs:L.slice(0, q.n) }; } if(q.ids.length>30) throw deny(); S.reads=(S.reads||0)+1; S.readIds=(S.readIds||[]).concat(q.ids); await new Promise(r=>setTimeout(r, 30)); return { docs:q.ids.filter(i=>S.docs[q.path+'/'+i]).map(i=>docSnap(q.path+'/'+i)) }; }
export function writeBatch(){ const ops=[]; return { set(r,d,o){ ops.push([r,d,o]); }, async commit(){ if(ops.some(([r,d])=>!canWrite(r.path, d))) throw deny(); ops.forEach(x=>write(...x)); fire(); } }; }
export default {};`;
const AUTHSTUB = `export const indexedDBLocalPersistence={}, browserLocalPersistence={}; const user=id=>({ uid:id, isAnonymous:true, getIdToken:async()=>'tok' });
const A={ currentUser:null }; let cb=null; window.__auth=A; export function initializeAuth(){ return A; } export function onAuthStateChanged(a,f){ cb=f; setTimeout(()=>f(A.currentUser),0); return ()=>{}; }
export async function deleteUser(){ window.__deleted=true; } export async function signOut(){} export async function signInAnonymously(){ await new Promise(r=>setTimeout(r,60)); A.currentUser=user('me'); if(cb) cb(A.currentUser); return { user:A.currentUser }; }`;
module.exports = { FSTUB, AUTHSTUB };
