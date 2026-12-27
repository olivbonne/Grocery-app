/* v4.02: likes, dislikes and saves on recipes (O, 27 December 2026: "use shall be able to rate the recipe ... sharing the number of user saving recipe, the like
   dislike"; "the social part should be there first, and then it can be removed in the setting to be just local"; "a bit cleaner and neater"; "Move the save
   icon to left of thumbs up").

   The fake database holds the rules of firebase/firestore.rules for the two new places (the sum moves only by the writer's own vote; a list's words are
   written only in one's own name). The rules themselves were run in Firebase's own emulator: .claude/tests/rules-ratings.mjs, by hand.

   WHAT THESE CHECKS HAVE TO PROVE:
   A. a recipe's key: the same page is one recipe however its address is written; two pages are two; a typed recipe has a key of its own and is never sent;
   B. before the rules are published nothing is drawn, asked or sent, in Recipes, on a recipe or in Settings, and a like left over is not either;
   C. once they are: save, like, dislike in that order, everyone's numbers, who on the list likes it (not somebody taken off); nothing is sent before
      the question is answered; a like, a change of mind, a word and a save each move the sums by one, and no more; the database busy: asked again;
   D. My list takes this person's back out of the sums and shows the list alone, Everyone puts it back; Delete my account takes everything back;
   E. the tiles (a percentage from ten ratings on, the number before), Most liked, thirty recipes to a question, and none asked twice;
   H. comments: from the list only, the most liked first, one like a person, never of one's own; what is being typed survives a change from another phone;
      deleted and put back; nothing written is ever drawn as code; none on a recipe before the rules are published;
   F. no signal: the like shows and goes later; 320 px, dark, French: nothing cut, every button big enough. */
const fs = require('fs'), path = require('path');
const { openSettings } = require('./_nav.js');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : typeof x === 'string' ? x : JSON.stringify(x)]);
const FSTUB = `const S = window.__srv; S.subs = [];
const J = v => v===undefined ? undefined : JSON.parse(JSON.stringify(v)), DEL = new (class Gone{})();
export const initializeApp=()=>({}); export const getFirestore=()=>({}); export const initializeFirestore=()=>({});
export const persistentLocalCache=()=>({}); export const persistentMultipleTabManager=()=>({});
export const doc=(db,...p)=>({ kind:'doc', path:p.join('/') }); export const collection=(db,...p)=>({ kind:'col', path:p.join('/') }); export const deleteField=()=>DEL;
const deny = () => Object.assign(new Error('Missing or insufficient permissions.'), { code:'permission-denied' });
const uid = () => { const u = window.__auth && window.__auth.currentUser; return u ? u.uid : ''; };
const member = c => { const a = S.docs['access/'+c]; return !!(uid() && a && a.acl && a.acl[uid()] === true); };
const canRead = p => { const s = p.split('/'); return s[0]==='access' ? !S.docs[p] || member(s[1]) : s[0]==='lists' ? (s[2]==='social' && S.nosocial ? false : member(s[1])) : s[0]==='ratings' ? !!uid() && (s.length<3 || s[3]===uid()) : true; };
const canWrite = (p, d) => { const s = p.split('/'); if(s[0]==='ratings') return false;   /* only a sum and a vote together: runTransaction below */
  if(s[2]==='social') return !S.nosocial && member(s[1]) && d.uid===uid() && p.endsWith('__'+uid()); if(s[0]==='access'){ const a = S.docs[p]; if(!uid()) return false; if(!a || member(s[1])) return true;
    return Object.keys(d.acl||{}).join()===uid() && Object.keys(a.acl).length < 12 && ((a.openUntil||0) > Date.now() || (d.joinProof||{})[uid()] === a.joinKey); }
  if(s[0]==='lists'){ if(s.length===2 && ((d.members||[]).length > 4)) return false; return s.length===2 && !S.docs[p] ? true : member(s[1]); } return true; };
const mergeD=(a,b)=>{ const o=Object.assign({}, a||{}); for(const k of Object.keys(b||{})){ const v=b[k]; if(v===DEL) delete o[k]; else o[k]=(v && typeof v==='object' && !Array.isArray(v)) ? mergeD(o[k] && typeof o[k]==='object' ? o[k] : {}, v) : v; } return o; };
const sortD=v=>Array.isArray(v)?v.map(sortD):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,sortD(v[k])])):v;   // the real one gives keys back sorted
const docSnap=(p,old)=>{ const d=old||S.docs[p]; return { id:p.split('/').pop(), exists:()=>d!==undefined, data:()=>sortD(J(d)), metadata:{ hasPendingWrites:false, fromCache:!!old } }; };
const colSnap=p=>({ docs:Object.keys(S.docs).filter(k=>k.indexOf(p+'/')===0 && k.slice(p.length+1).indexOf('/')<0).map(k=>docSnap(k)), metadata:{ hasPendingWrites:false, fromCache:false } });
function tell(s){ if(!S.subs.includes(s)) return; if(!canRead(s.r.path)){ S.subs=S.subs.filter(x=>x!==s); if(s.er) s.er(deny()); return; } s.cb(s.r.kind==='doc' ? docSnap(s.r.path) : colSnap(s.r.path)); }
const fire=window.__fire=()=>S.subs.slice().forEach(s=>setTimeout(()=>tell(s), 0));
export function onSnapshot(r, a, b, c){ const s={ r, cb:typeof a==='function'?a:b, er:typeof a==='function'?b:c }; S.subs.push(s); S.asked=(S.asked||0)+1;
  const old=(S.old||{})[r.path]; if(old) setTimeout(()=>{ if(S.subs.includes(s)) s.cb(docSnap(r.path, old)); }, 0);
  setTimeout(()=>tell(s), old ? 120 : (S.slow||20)); return ()=>{ S.subs=S.subs.filter(x=>x!==s); }; }
function write(r, d, o){ if(!canWrite(r.path, d)){ S.no=(S.no||0)+1; throw deny(); } S.writes.push({ path:r.path, data:J(d) }); S.docs[r.path]=(o && o.merge) ? mergeD(S.docs[r.path], d) : J(d); }
export async function setDoc(r, d, o){ await 0; write(r, d, o); fire(); }
export async function runTransaction(db, fn){ if(S.offline) return new Promise(()=>{}); await new Promise(r=>setTimeout(r, 80)); const w=[]; const v=await fn({ get:async r=>{ if(!canRead(r.path)) throw deny(); return docSnap(r.path); }, set:(...x)=>w.push(x) }); if(w.some(([r])=>r.path.indexOf('ratings/')===0)){ sums(w); return v; } w.forEach(x=>write(...x)); if(w.length) fire(); return v; }
/* firebase/firestore.rules, ratings/{key}: the sum moves by exactly what the writer's own vote moved */
function sums(w){ const F=['u','d','s','a','b','c','e','f'], [a, v]=['ratings/','/votes/'].map((t,i)=>w.find(([r])=>i ? r.path.indexOf(t)>0 : r.path.split('/').length===2)), was=S.docs[v && v[0].path]||{}, old=S.docs[a && a[0].path]||{};
  if(S.busyOnce){ S.busyOnce--; throw deny(); }
  const bad=!a || !v || !uid() || v[0].path!==a[0].path+'/votes/'+uid() || !/^ratings\\/w-[a-z0-9]{10,40}$/.test(a[0].path) || F.some(k=>![0,1].includes(v[1][k]) || a[1][k]!==(old[k]||0)+v[1][k]-(was[k]||0)) || v[1].u+v[1].d>1 || Object.keys(a[1]).length!==8;
  if(bad){ S.no=(S.no||0)+1; throw deny(); } S.docs[a[0].path]=J(a[1]); S.docs[v[0].path]=J(v[1]); S.sent=(S.sent||0)+1; }
export async function deleteDoc(r){ await 0; S.gone=(S.gone||[]).concat(r.path); delete S.docs[r.path]; fire(); }
export const documentId=()=>'id', where=(...x)=>x, limit=n=>n, query=(c, w)=>({ path:c.path, ids:w[2] });
export async function getDocs(q){ if(S.offline) throw Object.assign(new Error('offline'), { code:'unavailable' }); if(q.ids.length>30) throw deny(); S.reads=(S.reads||0)+1; S.readIds=(S.readIds||[]).concat(q.ids); await new Promise(r=>setTimeout(r, 30)); return { docs:q.ids.filter(i=>S.docs[q.path+'/'+i]).map(i=>docSnap(q.path+'/'+i)) }; }
export function writeBatch(){ const ops=[]; return { set(r,d,o){ ops.push([r,d,o]); }, async commit(){ if(ops.some(([r,d])=>!canWrite(r.path, d))) throw deny(); ops.forEach(x=>write(...x)); fire(); } }; }
export default {};`;
const AUTHSTUB = `export const indexedDBLocalPersistence={}, browserLocalPersistence={}; const user=id=>({ uid:id, isAnonymous:true, getIdToken:async()=>'tok' });
const A={ currentUser:null }; let cb=null; window.__auth=A; export function initializeAuth(){ return A; } export function onAuthStateChanged(a,f){ cb=f; setTimeout(()=>f(A.currentUser),0); return ()=>{}; }
export async function deleteUser(){ window.__deleted=true; } export async function signOut(){} export async function signInAnonymously(){ await new Promise(r=>setTimeout(r,60)); A.currentUser=user('me'); if(cb) cb(A.currentUser); return { user:A.currentUser }; }`;

(async () => {
  const [port, out] = process.argv.slice(2), errors = []; const base = `http://127.0.0.1:${port}/index.html`;
  const S = await import('file://' + path.join(ROOT, 'js/social.js')), { LIBRARY } = await import('file://' + path.join(ROOT, 'js/data/library.js'));
  const BUTTER = LIBRARY.find(r => r.id === 'lib-indian-butter-chicken'), CARB = LIBRARY.find(r => r.id === 'lib-italian-spaghetti-carbonara'), key = r => S.key(r), KB = key(BUTTER), KC = key(CARB), Z = o => Object.assign({ u:0, d:0, s:0, a:0, b:0, c:0, e:0, f:0 }, o);
  const mine = (L, o) => Object.assign({ id:'pr' + L.id.slice(-6), name:L.name, emoji:'', ing:L.ing, servings:4, src:L.src, pic:'', steps:L.steps, course:'main', lib:L.id }, o);
  const TYPED = { id:'prtyped', name:'Mum\'s soup', emoji:'', ing:[{ name:'leek', qty:2, weight:'' }], servings:4, src:'', pic:'', steps:['Boil.'], course:'main' };
  const DOC = o => Object.assign({ items:[], itemTomb:{}, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:['O', 'Ana', 'Leo'], name:'Groceries', baMeta:{ label:'Buy again', emoji:'b', img:'', pos:99 }, predictReset:0, purch:{}, plan:{ days:{}, recipes:[mine(BUTTER), mine(CARB), TYPED], saved:[] }, parts:['items', 'regulars', 'prices', 'spend'], v:4 }, o || {});
  const say = (k, u, by, v, at) => ({ [`lists/l1/social/r_${k}__${u}`]:{ k:'r', r:k, uid:u, by, v, at:at || 5 } });
  const SRV = x => ({ 'lists/l1':DOC(), 'access/l1':{ acl:{ me:true, ana:true, leo:true, old:false }, names:{ me:'O', ana:'Ana', leo:'Leo', old:'Zed' }, joinKey:'abcdefghijklmnopqrstuv', openUntil:0, joinProof:{} },
    ...say(KB, 'ana', 'Ana', 1), ...say(KB, 'leo', 'Leo', -1), ...say(KB, 'old', 'Zed', 1), ['ratings/' + KB]:Z({ u:46, d:4, s:214, a:31, b:18 }), ['ratings/' + KC]:Z({ u:3 }), ...(x || {}) });
  const browser = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium' });
  const phone = async o => { const ctx = await browser.newContext({ viewport:{ width:o.w || 390, height:844 }, deviceScaleFactor:2, hasTouch:true });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript', body:/firebase-auth\.js/.test(r.request().url()) ? AUTHSTUB : FSTUB }));
    const P = { ctx }, page = P.page = await ctx.newPage(); page.setDefaultTimeout(7000); page.on('pageerror', e => errors.push('PAGEERR ' + e.message)); page.on('dialog', d => d.accept());
    page.on('console', m => { if(m.type() === 'error' && !/Failed to load resource|Content Security/i.test(m.text()) && !(P.left && /insufficient permissions/.test(m.text()))) errors.push(m.text().slice(0, 160)); });
    await page.addInitScript(`(()=>{ const saved=localStorage.getItem('t_docs'); window.__srv=Object.assign({ docs:saved?JSON.parse(saved):${JSON.stringify(o.srv || SRV())}, writes:[] }, ${JSON.stringify(o.set || {})}); addEventListener('pagehide',()=>localStorage.setItem('t_docs',JSON.stringify(window.__srv.docs)));
      if(localStorage.getItem('t_on')) return; const L=${JSON.stringify(Object.assign({ t_on:'1', ml_installhint:'1', ml_appmig163:'1', ml_me:'O', ml_onb:'{"done":1}', ml_lists:JSON.stringify([{ code:'l1', name:'Groceries' }]), ml_lastlist:'l1' }, o.ls || {}))}; for(const k in L) localStorage.setItem(k, L[k]); })()`);
    P.wait = w => page.waitForTimeout(w); P.go = async w => { await page.goto(base, { waitUntil:'domcontentloaded' }); await P.wait(w || 1300); };
    P.tap = async (s, w) => { await page.locator(s).first().click(); await P.wait(w || 350); }; P.has = s => page.evaluate(s => !!document.querySelector(s), s); P.ls = k => page.evaluate(k => localStorage.getItem(k), k);
    P.txt = s => page.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() : ''; }, s); P.db = p => page.evaluate(p => window.__srv.docs[p], p); P.srv = k => page.evaluate(k => window.__srv[k], k);
    P.set = o => page.evaluate(o => { Object.assign(window.__srv, o); }, o); P.shot = async n => { if(out) await page.screenshot({ path:out.replace(/\.png$/, '') + '-' + n + '.png' }); };
    P.recipes = async () => { await P.tap('#planNav, #planNavP, #planNavS', 900); if(await P.has('[data-planview="recipes"]')) await P.tap('[data-planview="recipes"]', 700); };
    P.open = async (id, w) => { await P.tap(`[data-propen="${id}"]`, w || 600); }; P.back = () => P.tap('#lbBack', 500);
    P.planning = async () => { await openSettings(page, true); await P.wait(500); await page.evaluate(() => [...document.querySelectorAll('.optsect')].find(x => x.dataset.sect === 'Planning').click()); await P.wait(400); };
    await P.go(o.wait); return P; };
  const BID = mine(BUTTER).id, CID = mine(CARB).id, row = P => P.page.evaluate(() => [...document.querySelectorAll('.socrow button:not([data-soccm])')].map(b => b.getAttribute('aria-label') + '|' + b.innerText.trim() + (b.classList.contains('on') ? '|on' : '')));

  const A = async () => { const k = u => S.key({ src:u }), same = (...u) => new Set(u.map(k)).size === 1;
    ok('one page is one recipe, however its address is written', same('https://www.recipetineats.com/butter-chicken/', 'http://recipetineats.com/butter-chicken?utm_source=x&fbclid=1', 'https://m.recipetineats.com/Butter-Chicken/#recipe', 'https://recipetineats.com/butter-chicken/amp/'));
    ok('…a video too', same('https://youtu.be/dQw4w9WgXcQ?si=a', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3', 'https://youtube.com/shorts/dQw4w9WgXcQ') && same('https://www.tiktok.com/@a/video/7234567890?_r=1', 'https://m.tiktok.com/@b/video/7234567890') && same('https://www.instagram.com/reel/AbC_1/?igsh=q', 'https://instagram.com/p/AbC_1'));
    ok('two pages are two recipes, and an address whose page is in its query keeps it', !same('https://a.com/x', 'https://a.com/y') && !same('https://a.com/r.php?id=1', 'https://a.com/r.php?id=2') && !same('https://youtu.be/dQw4w9WgXcQ', 'https://youtu.be/dQw4w9WgXcR'));
    const all = LIBRARY.map(key); ok('the 60 library recipes have 60 keys, in the shape the database takes, and none can be read back', new Set(all).size === LIBRARY.length && all.every(x => /^w-[a-z0-9]{22}$/.test(x)), all[0]);
    ok('a typed recipe has its own kind of key', S.key(TYPED) === 'p-prtyped' && S.key({ src:'not a link', id:'x1' }) === 'p-x1');
    const src = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8'), rules = fs.readFileSync(path.join(ROOT, 'firebase/firestore.rules'), 'utf8');
    ok('ml_soc… is in both look exclusion lists, the file is kept for no signal, the rules are in the repo', (src.match(/\|ml_soc\|/g) || []).length === 2 && /"\/js\/social\.js\?v=/.test(sw) && /match \/ratings\/\{key\}/.test(rules) && /match \/social\/\{sid\}/.test(rules)); };

  const B = async () => { const P = await phone({ set:{ nosocial:true }, ls:{ ml_soc_on:'1', ml_soc:'e', ml_soc_mine:JSON.stringify({ [KB]:{ v:1, t:'a', s:'', at:9 } }) } });
    await P.recipes(); await P.wait(600); ok('rules not published: the tiles are as before', await P.has(`[data-propen="${BID}"]`) && !await P.has('.soct, .socfc'), await P.txt(`[data-propen="${BID}"]`));
    await P.open(BID); ok('…a recipe too: no row, no numbers', await P.txt('.rpage h2') === 'Butter chicken' && !await P.has('.socrow, .socbox, .socwho'));
    await P.tap('#lbSave'); /* SUPERSEDED by v4.05 (O's pick, "Covers on top"): the way out is on the collections' sheet */ await P.tap('#collRm'); await P.wait(1600); ok('…nothing is asked or sent, and saving still works', !await P.srv('reads') && !await P.srv('sent') && await P.ls('ml_soc_on') === null && (await P.db('lists/l1')).plan.recipes.some(r => r.name === 'Butter chicken' && r.hid), '');
    await P.page.locator('#lbBack').click(); await P.wait(400); await P.page.locator('#prSort').click(); await P.wait(300); ok('…Most liked is not offered', !await P.has('[data-prsort="like"]') && await P.has('[data-prsort="az"]')); await P.page.locator('#prSortBg').click({ position:{ x:5, y:300 } }); await P.wait(300);
    await P.planning(); ok('…and Settings has no Ratings', !await P.has('[data-opt-soc]') && await P.has('[data-opt-stepamt]')); await P.ctx.close(); };

  const C = async () => { const P = await phone({}); await P.recipes(); await P.wait(700); await P.open(BID); await P.wait(300);
    ok('save, like, dislike, in that order, with everyone\'s numbers', (await row(P)).join() === 'Saved, 214 people|214|on,Like, 46 people|46,Dislike, 4 people|4', await row(P)); await P.shot('row');
    ok('who on the list likes it, by name; somebody taken off is not there', await P.txt('.socwho > span:last-child') === "Ana likes it. Leo doesn't like it", await P.txt('.socwho'));
    ok('under the ingredients: how many, and the words picked most', /46 liked 4 disliked Delicious 31 Easy 18$/.test(await P.txt('.socbox')), await P.txt('.socbox'));
    await P.tap('[data-soc="1"]'); ok('a first like shows at once and asks who it counts for', (await row(P))[1] === 'Like, 47 people|47|on' && await P.has('#socSheet'), await row(P)); await P.shot('ask');
    await P.wait(1700); ok('nothing has gone to everyone before the answer; the list has it, with the name', !await P.srv('sent') && (await P.db(`lists/l1/social/r_${KB}__me`)).v === 1 && (await P.db(`lists/l1/social/r_${KB}__me`)).by === 'O' && (await P.db('ratings/' + KB)).u === 46);
    await P.set({ busyOnce:2 }); await P.tap('#socAll'); await P.wait(2600); ok('answered: it counts, once, though the database was busy twice', !await P.has('#socSheet') && await P.srv('sent') === 1 && (await P.db('ratings/' + KB)).u === 47 && (await row(P))[1] === 'Like, 47 people|47|on', await P.db('ratings/' + KB));
    ok('the list says so too', await P.txt('.socwho > span:last-child') === "You and Ana like it. Leo doesn't like it", await P.txt('.socwho')); await P.shot('liked');
    await P.tap('[data-socw="b"]'); await P.wait(1900); ok('a word is counted with it', (await P.db('ratings/' + KB)).b === 19 && await P.page.evaluate(() => document.querySelector('[data-socw="b"]').getAttribute('aria-pressed') === 'true'));
    await P.tap('[data-soc="-1"]'); await P.wait(1900); { const d = await P.db('ratings/' + KB); ok('a change of mind moves both sums, and the word goes', d.u === 46 && d.d === 5 && d.b === 18 && !await P.has('.socw'), d); }
    await P.tap('[data-soc="-1"]'); await P.wait(1900); ok('pressed again, it is taken back everywhere', JSON.stringify(await P.db('ratings/' + KB)) === JSON.stringify(Z({ u:46, d:4, s:214, a:31, b:18 })) && (await P.db(`lists/l1/social/r_${KB}__me`)).v === 0 && (await row(P))[2] === 'Dislike, 4 people|4', await P.db('ratings/' + KB));
    await P.page.evaluate(k => { const D = window.__srv.docs, p = `lists/l1/social/r_${k}__leo`; D[p] = Object.assign({}, D[p], { v:1, at:77 }); D['ratings/' + k] = Object.assign({}, D['ratings/' + k], { u:47, d:3 }); window.__fire(); }, KB); await P.wait(3700);
    ok('somebody on the list changes their mind: their name and the numbers follow', (await row(P))[1] === 'Like, 47 people|47' && (await row(P))[2] === 'Dislike, 3 people|3' && await P.txt('.socwho > span:last-child') === 'Ana and Leo like it', [await row(P), await P.txt('.socwho')]);
    await P.back(); await P.tap('[data-prsrc="library"]', 600); await P.tap('[data-libopen="lib-indian-chana-masala"]', 600); const K = key(LIBRARY.find(r => r.id === 'lib-indian-chana-masala'));
    ok('a recipe nobody has rated has bare icons and no box', (await row(P)).join() === 'Save|,Like|,Dislike|' && !await P.has('.socbar, .socwho'), await row(P));
    await P.tap('[data-socsave]', 500); await P.wait(1900); ok('the bookmark in the row saves it, as the button at the foot does, and it is counted', (await row(P))[0] === 'Saved, 1 person|1|on' && (await P.db('ratings/' + K)).s === 1 && await P.txt('#lbSave') === 'Saved', await row(P));
    await P.tap('[data-socsave]', 400); await P.tap('#collRm', 400); const out1 = (await row(P))[0]; await P.tap('#undoBtn', 400); const back = await P.txt('#lbSave') === 'Saved'; await P.wait(1900); ok('taken out, then Undo: saved again, and still counted once', out1 === 'Save|' && back && (await P.db('ratings/' + K)).s === 1, [out1, back, await P.db('ratings/' + K)]);
    await P.tap('[data-socsave]', 500); await P.tap('#collRm', 400); await P.wait(1900); ok('…and pressed again it is out, and no longer counted', (await P.db('ratings/' + K)).s === 0 && (await row(P))[0] === 'Save|', [await row(P), await P.db('ratings/' + K)]); await P.back();
    await P.tap('[data-prsrc="mine"]', 600); const sent = await P.srv('sent'); await P.open('prtyped'); ok('a typed recipe: like and dislike for the list, no bookmark', (await row(P)).join() === 'Like|,Dislike|', await row(P));
    await P.tap('[data-soc="1"]'); await P.wait(1900); ok('…and it never goes to everyone', await P.srv('sent') === sent && (await P.db('lists/l1/social/r_p-prtyped__me')).v === 1 && (await row(P))[0] === 'Like, 1 person|1|on' && !await P.has('.socw'));
    ok('every write kept the rules', !await P.srv('no'), String(await P.srv('no'))); await P.ctx.close(); };

  const D = async () => { const P = await phone({ ls:{ ml_soc:'e' } }); await P.recipes(); await P.wait(600); await P.open(BID); await P.tap('[data-soc="1"]'); await P.wait(1900); await P.back();
    await P.planning(); const seg = () => P.page.evaluate(() => [...document.querySelectorAll('[data-opt-soc]')].map(b => b.innerText.trim() + (b.classList.contains('on') ? '*' : '')).join());
    ok('Settings, Planning has Ratings, on Everyone', await seg() === 'Everyone*,My list' && /Likes, dislikes and saves/.test(await P.txt('.optpage'))); await P.page.locator('[data-opt-soc="l"]').scrollIntoViewIfNeeded(); await P.shot('settings');
    await P.tap('[data-opt-soc="l"]'); await P.wait(1500); ok('My list takes this person\'s like back out of everyone\'s, and keeps it on the list', await seg() === 'Everyone,My list*' && (await P.db('ratings/' + KB)).u === 46 && (await P.db(`lists/l1/social/r_${KB}__me`)).v === 1, await P.db('ratings/' + KB));
    const reads = await P.srv('reads'); await P.recipes(); await P.wait(500); ok('the tiles show faces in place of a percentage, the names only spoken', await P.page.evaluate(id => { const e = document.querySelector(`[data-propen="${id}"] .sr`); return !!e && e.offsetWidth <= 1; }, BID) && await P.page.evaluate(id => document.querySelectorAll(`[data-propen="${id}"] .socfc i`).length, BID) === 3 && !await P.has('.soct')); await P.shot('listtiles');
    await P.open(BID); ok('a recipe counts the list alone, with no bookmark, no words and no box', (await row(P)).join() === 'Like, 2 people|2|on,Dislike, 1 person|1' && !await P.has('.socbar, .socw') && await P.srv('reads') === reads, await row(P));
    await P.back(); await P.planning(); await P.tap('[data-opt-soc="e"]'); await P.wait(1500); ok('Everyone puts it back', (await P.db('ratings/' + KB)).u === 47);
    await P.page.evaluate(() => window.__srv.docs['lists/l1/social/r_' + arguments[0]], 0).catch(() => {});
    /* the same person on another phone, later */
    await P.page.evaluate(([k]) => { const p = `lists/l1/social/r_${k}__me`; window.__srv.docs[p] = Object.assign({}, window.__srv.docs[p], { v:-1, at:Date.now() + 5000 }); window.__fire(); }, [KB]); await P.wait(2600); await P.recipes(); await P.open(BID); await P.wait(300);
    ok('this account\'s word from another phone is this person\'s here too', (await row(P))[2].endsWith('|on') && (await P.db('ratings/' + KB)).d === 5, [await row(P), await P.db('ratings/' + KB)]); await P.back();
    await openSettings(P.page, true); await P.wait(400); await P.page.evaluate(() => [...document.querySelectorAll('.optsect')].find(x => x.dataset.sect === 'Account').click()); await P.wait(400);
    P.left = true;   /* the list's own listeners are refused once the account is off it: the app logs that, before this version too */ const del = await P.page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /^Delete my account$/.test(b.textContent.trim())); if(b) b.click(); return !!b; }); await P.wait(700); await P.page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /^Delete my account$/.test(b.textContent.trim())); if(b) b.click(); }).catch(() => {});
    await P.wait(3000); { const d = await P.db('ratings/' + KB) || {}, left = [await P.db(`ratings/${KB}/votes/me`), await P.db(`lists/l1/social/r_${KB}__me`)]; ok('Delete my account takes the vote out of the sums and deletes what was this person\'s', del && d.u === 46 && d.d === 4 && !left[0] && !left[1] && !!await P.db(`lists/l1/social/r_${KB}__ana`), [del, d, left]); } await P.ctx.close(); };

  const E = async () => { const P = await phone({ ls:{ ml_soc:'e' } }); await P.recipes(); await P.wait(800); const sub = id => P.page.evaluate(id => document.querySelector(`[data-propen="${id}"] small`).innerText.replace(/\s+/g, ' ').trim(), id);
    ok('a tile: the share who like it from ten ratings on, the number before that', /92%$/.test(await sub(BID)) && / 3$/.test(await sub(CID)), [await sub(BID), await sub(CID)]); await P.shot('tiles');
    await P.tap('#prSort'); await P.tap('[data-prsort="like"]', 500); const order = () => P.page.evaluate(() => [...document.querySelectorAll('[data-propen] b')].map(b => b.innerText)); const o1 = await order();
    ok('Most liked: the best share first, one with few ratings after it, one with none last', o1[0] === 'Butter chicken' && o1[1] === 'Spaghetti carbonara' && o1[2] === "Mum's soup", o1);
    await P.tap('[data-prsrc="library"]', 900); const ids = await P.srv('readIds'); ok('the library: sixty recipes, thirty to a question, none asked twice', new Set(ids).size === ids.length && ids.length === LIBRARY.length && await P.srv('reads') <= 4, [ids.length, await P.srv('reads')]);
    const n = await P.srv('reads'); await P.tap('[data-prsrc="mine"]', 400); await P.tap('[data-prsrc="library"]', 600); ok('…and not again for six hours', await P.srv('reads') === n); await P.ctx.close(); };

  const G = async () => { const P = await phone({ ls:{ ml_soc:'e' } }); await P.recipes(); await P.wait(700); await P.ctx.setOffline(true); await P.open(BID); await P.tap('[data-soc="1"]'); await P.wait(1800);
    ok('no signal: the like shows, nothing is lost or sent', (await row(P))[1] === 'Like, 47 people|47|on' && !await P.srv('sent')); await P.ctx.setOffline(false); await P.wait(1500); ok('…and it is counted once the signal is back', (await P.db('ratings/' + KB)).u === 47); await P.ctx.close();
    for(const [w, ls, n] of [[320, { ml_soc:'e', ml_theme:'dark' }, 'dark'], [320, { ml_soc:'', ml_lang:'fr' }, 'fr'], [390, { ml_soc:'l', ml_lang:'fr' }, 'frlist']]){ const Q = await phone({ w, ls, srv:SRV({ [`lists/l1/social/c_${KB}_a1__ana`]:{ k:'c', r:KB, uid:'ana', by:'Ana', x:'A_very_long_word_without_a_single_space_in_it_to_see_whether_it_is_cut_or_wraps', at:Date.now() - 9e8 } }) }); await Q.recipes(); await Q.wait(600); await Q.open(BID); await Q.tap('[data-soc="1"]', 600); if(n === 'fr') await Q.shot('frask');
      const bad = () => Q.page.evaluate(() => [...document.querySelectorAll('.socrow button, .socw button, #socSheet button, #socCm button')].filter(b => { const r = b.getBoundingClientRect(); return r.height < 43.5 || r.width < 43.5; }).map(b => b.textContent).concat([...document.querySelectorAll('.socrow, .socwho, .socbox p, .soccm *, #socSheet *')].filter(e => e.scrollWidth > e.clientWidth + 1 && e.clientWidth).map(e => 'cut ' + (e.className.baseVal || e.className || e.id)), document.documentElement.scrollWidth > innerWidth ? ['page'] : [])); const b1 = await bad(); if(n === 'fr') await Q.tap('#socAll', 400); const b2 = await bad();
      ok(`${n} ${w}: nothing cut, every button big enough`, !b1.length && !b2.length && await Q.has('.socrow'), [...b1, ...b2]); if(n !== 'dark') ok(`${n}: the names' line is French`, /^Vous et Ana aimez\. Leo n’aime pas$/.test(await Q.txt('.socwho > span:last-child')), await Q.txt('.socwho')); await Q.shot(n); await Q.ctx.close(); } };

  const H = async () => { const c = (id, u, by, x, at) => ({ [`lists/l1/social/c_${KB}_${id}__${u}`]:{ k:'c', r:KB, uid:u, by, x, at } }), now = Date.now();
    const like = (cid, u) => ({ [`lists/l1/social/l_${cid}__${u}`]:{ k:'l', r:KB, c:cid, uid:u, by:u, v:1, at:5 } }), C1 = `c_${KB}_a1__ana`, C2 = `c_${KB}_b2__leo`;
    const P = await phone({ ls:{ ml_soc:'e' }, srv:SRV({ ...c('a1', 'ana', 'Ana', 'More ginger <img src=x onerror="window.__bad=1">', now - 3 * 86400000), ...c('b2', 'leo', 'Leo', 'Too hot for the kids', now - 7200000), ...c('z9', 'old', 'Zed', 'From somebody taken off', now), ...like(C1, 'leo'), ...like(C1, 'ana'), ...like(C1, 'old') }) });
    const list = () => P.page.evaluate(() => [...document.querySelectorAll('.soccm')].map(e => e.innerText.replace(/\s+/g, ' ').trim())), bubble = () => P.page.evaluate(() => { const b = document.querySelector('[data-soccm]'); return b.getAttribute('aria-label') + '|' + b.innerText.trim(); });
    await P.recipes(); await P.wait(500); await P.open(BID); await P.wait(300); const L = await list();
    ok('comments: the most liked first; a like of one\'s own and of somebody taken off do not count, nor does their comment', L.length === 2 && /^A Ana 3 days ago More ginger <img .* 1$/.test(L[0]) && /^L Leo 2 hours ago Too hot for the kids$/.test(L[1]), L);
    ok('words stay words, whatever is typed', !await P.page.evaluate(() => window.__bad || document.querySelector('.soccm img')) && await bubble() === '2 comments|2', await bubble());
    ok('the bubble is the last of the row, and goes to them', await P.page.evaluate(() => document.querySelector('.socrow').lastElementChild.matches('[data-soccm]'))); await P.tap('[data-soccm]', 900); ok('…they are on the screen', await P.page.evaluate(() => { const r = document.querySelector('#socText').getBoundingClientRect(); return r.top >= 0 && r.bottom < innerHeight; })); await P.shot('comments');
    await P.page.locator(`[data-soclike="${C2}"]`).click(); await P.wait(400); ok('a like of one: written in this person\'s name, and it moves up when it has as many and is newer', (await P.db(`lists/l1/social/l_${C2}__me`)).v === 1 && /^L Leo .* 1$/.test((await list())[0]) && await P.page.evaluate(() => document.querySelector('[data-soclike]').getAttribute('aria-pressed') === 'true'), await list());
    await P.page.locator(`[data-soclike="${C2}"]`).click(); await P.wait(400); ok('…and taken back', (await P.db(`lists/l1/social/l_${C2}__me`)).v === 0 && /^A Ana/.test((await list())[0]));
    await P.tap('#socPost'); ok('nothing written: it says so', /Write a comment first/.test(await P.txt('#toast')) && (await list()).length === 2);
    await P.page.locator('#socText').click(); await P.page.keyboard.type('Half the cream'); await P.page.evaluate(() => { window.__srv.docs['lists/l1/social/c_x_q__leo'] = { k:'c', r:'x', uid:'leo', by:'Leo', x:'y', at:1 }; window.__srv.docs['lists/l1'] = Object.assign({}, window.__srv.docs['lists/l1'], { predictReset:1 }); window.__fire(); }); await P.wait(500);
    ok('a change from another phone while typing: the box, the words and the keyboard stay', await P.page.evaluate(() => document.activeElement && document.activeElement.id === 'socText' && document.activeElement.value === 'Half the cream')); await P.page.keyboard.type(' is enough');
    await P.tap('#socPost', 500); const mineId = await P.page.evaluate(k => Object.keys(window.__srv.docs).find(p => p.startsWith(`lists/l1/social/c_${k}_`) && p.endsWith('__me')), KB), D = mineId && await P.db(mineId);
    ok('posted: on the list under this person\'s name, the box empty again, with no like button on it', D && D.x === 'Half the cream is enough' && D.by === 'O' && D.uid === 'me' && !await P.page.evaluate(() => document.querySelector('#socText').value) && (await list()).some(x => /^O O just now Half the cream is enough Delete$/.test(x)) && await bubble() === '3 comments|3' && await P.page.evaluate(() => document.querySelectorAll('[data-soclike]').length) === 2, [D, await list(), await bubble()]); await P.shot('posted');
    await P.tap('[data-socdel]', 500); const gone = !await P.db(mineId); await P.tap('#undoBtn', 500); ok('deleted, and Undo puts it back', gone && (await P.db(mineId)).x === 'Half the cream is enough' && (await list()).length === 3);
    ok('no comment has gone anywhere but the list', !(await P.page.evaluate(() => Object.keys(window.__srv.docs).filter(p => /Half the cream/.test(JSON.stringify(window.__srv.docs[p]))))).some(p => !p.startsWith('lists/l1/social/'))); await P.back();
    await P.open('prtyped'); ok('a typed recipe can have them too, and starts with none', await P.has('#socText') && !(await list()).length && await bubble() === 'Write a comment|'); await P.ctx.close(); };

  await Promise.all([A, B, C, D, E, G, H].map(async f => { try{ await f(); }catch(e){ ok(f.name + ' ran to its end', false, String(e && e.message).split('\n').slice(0, 3).join(' ')); } }));
  ok('no page errors', !errors.length, errors.slice(0, 5)); await browser.close();
  results.forEach(([n, c, x]) => console.log((c ? 'PASS' : 'FAIL') + '  ' + n + (c || !x ? '' : '   [' + x.slice(0, 700) + ']'))); console.log(`${results.filter(r => r[1]).length}/${results.length}`); process.exit(results.every(r => r[1]) ? 0 : 1);
})();
