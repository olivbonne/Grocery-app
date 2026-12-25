/* v3.47 — the household (December 2026): "Do the do later: who made a style [must be an account, not a name; two people
   saving at once must not overwrite each other]; Saved on this phone overlaps with your own style?"

   WHAT THESE CHECKS HAVE TO PROVE:
   - the appearance slots became styles kept on this phone (ml_mystyles): a look someone saved in a slot is moved over once,
     named after its slot (the curated looks are not), and the start slot is gone — a cold start no longer puts slot 1 back
     on over the look the phone wears (lesson 94);
   - the Advanced look page's "On this phone only" row lists them (Update, Delete), saves one, and offers the curated looks as
     "Starting points" — tapping one wears it as this phone's own look (no style followed);
   - a style saved on this phone is never sent (not in the list record), shows in the ⋯ menu marked "on this phone only", and
     is worn and deleted like the others;
   - where the database allows it, each list style is its own record lists/{code}/styles/{id} made by an ACCOUNT (uid): the
     owner's phone moves the list record's styles there (its own with its uid, others' with none) and claims styles/_list
     (owner = its account, the default kept); a new style is one record with the saver's uid and the list record's styles are
     left alone; another member's phone cannot change a style it did not make and never sees Make default;
   - a style record arriving while someone types in Edit item does not take the field away (lesson 95);
   - where the records are refused (the rules not yet published) the styles stay in the list record, as in v3.46;
   - the rules carry the styles match (uid checks, _list owner, no delete), and ml_mystyles is in both exclude lists;
   - no console error.

   TEST-BUG NOTES CARRIED FORWARD: v2.00 the seed returns early once seeded; v2.10 seed ml_appmig163. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
/* the fake database (v258/v275's), plus: a refused styles collection (listener error, write refused) */
const FSTUB = `const S = window.__srv || (window.__srv = { docs:{}, subs:[], writes:[] });
S.subs = [];
const J = v => v===undefined ? undefined : JSON.parse(JSON.stringify(v));
export const initializeApp=()=>({}); export const getFirestore=()=>({}); export const initializeFirestore=()=>({});
export const persistentLocalCache=()=>({}); export const persistentMultipleTabManager=()=>({});
export const doc=(db,...p)=>({ kind:'doc', path:p.join('/') });
export const collection=(db,...p)=>({ kind:'col', path:p.join('/') });
const meta = { hasPendingWrites:false, fromCache:false };
function docSnap(p){ const d=S.docs[p]; return { id:p.split('/').pop(), exists:()=>d!==undefined, data:()=>J(d), metadata:meta }; }
function colSnap(p){ return { docs:Object.keys(S.docs).filter(k=>k.indexOf(p+'/')===0 && k.slice(p.length+1).indexOf('/')<0).map(docSnap), metadata:meta }; }
function snapOf(r){ return r.kind==='doc' ? docSnap(r.path) : colSnap(r.path); }
function fire(){ S.subs.slice().forEach(s=>setTimeout(()=>{ if(S.subs.includes(s)) s.cb(snapOf(s.r)); }, 0)); }
S.set = (p, d) => { S.docs[p] = J(d); fire(); };
const refused = p => S.refuseStyles && /^lists\\/[^/]+\\/styles(\\/|$)/.test(p);
const deny = () => Object.assign(new Error('Missing or insufficient permissions.'), { code:'permission-denied' });
export function onSnapshot(r, a, b, c){ const cb = typeof a==='function' ? a : b, err = typeof a==='function' ? b : c;
  if(refused(r.path)){ S.listensRefused = (S.listensRefused||0) + 1; setTimeout(()=>err && err(deny()), 0); return ()=>{}; }
  const s={ r, cb }; S.subs.push(s);
  setTimeout(()=>{ if(S.subs.includes(s)) cb(snapOf(r)); }, 0); return ()=>{ S.subs = S.subs.filter(x=>x!==s); }; }
export async function setDoc(r, d){ if(refused(r.path)) throw deny(); S.writes.push({ path:r.path, data:J(d) }); S.docs[r.path]=J(d); fire(); }
export function writeBatch(){ const ops=[]; return { set(r,d){ ops.push([r,d]); },
  async commit(){ ops.forEach(([r,d])=>{ S.writes.push({ path:r.path, data:J(d) }); S.docs[r.path]=J(d); }); fire(); } }; }
export default {};`;
/* a signed-in phone: its account is window.__uid */
const AUTHSTUB = `export const indexedDBLocalPersistence={}, browserLocalPersistence={};
const A={ currentUser:null };
export function initializeAuth(){ A.currentUser = { uid:window.__uid || 'anon', email:null, isAnonymous:true, getIdToken:async()=>'t' }; return A; }
export function onAuthStateChanged(a,f){ setTimeout(()=>f(A.currentUser),0); return ()=>{}; }
export async function signInAnonymously(){ return { user:A.currentUser }; }
export async function signOut(){ A.currentUser=null; }`;
/* the basic stub: no collections, so the list keeps its styles in the record (and nothing is split) */
const BSTUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const T = 1765000000000, MKT = { ml_fill_v141:'1', ml_fill:'empty' }, BOLD = { ml_fill_v141:'1', ml_linew:'bold' };
const DOC = (o) => Object.assign({ items:[{ id:'i1', name:'Milk', cat:'fresh', qty:1, weight:'', checked:false, tags:[] }], buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:['O','P'], name:'Groceries', v:2,
  looks:{ '#styles':{ at:T, by:'O', def:'m', list:[{ id:'m', name:'Market', keys:MKT, at:T, by:'O' }, { id:'b', name:'Bold', keys:BOLD, at:T, by:'P' }] }, '*':{ at:T, by:'O', keys:MKT } } }, o || {});
const seed = (o) => `(() => {
  window.__uid = ${JSON.stringify(o.uid || '')};
  ${o.srv ? `window.__srv = { docs:${JSON.stringify(o.srv)}, subs:[], writes:[], refuseStyles:${!!o.refuseStyles} };` : ''}
  if(localStorage.getItem("t_seeded")) return; localStorage.setItem("t_seeded","1");
  const c = ${JSON.stringify(o.cache || DOC())}; c.mv = 2; localStorage.setItem("ml_cache_v101", JSON.stringify(c));
  localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me", ${JSON.stringify(o.me || 'O')}); if(localStorage.getItem("ml_optcoll")===null) localStorage.setItem("ml_optcoll","[]");
  localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_fill_v141","1"); localStorage.setItem("ml_installhint","1");
  ${o.extra || ''}
})()`;

(async () => {
  const [port] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath:'/opt/pw-browsers/chromium' });
    let ctx = null, pg = null, answer = 'x';
    const mk = async (o) => { if(ctx) await ctx.close(); ctx = await browser.newContext({ viewport:{ width:390, height:844 } });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status:200, contentType:'text/javascript',
        body: o.srv ? (/firebase-auth\.js/.test(r.request().url()) ? AUTHSTUB : FSTUB) : BSTUB }));
      pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if(m.type() !== 'error') return; const t = m.text(); if(/Failed to load resource|Content Security Policy/i.test(t)) return; errors.push((o.me || 'O') + ': ' + t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      pg.on('dialog', d => d.type() === 'prompt' ? d.accept(answer) : d.accept());
      await pg.addInitScript(seed(o)); await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil:'domcontentloaded' }); await pg.waitForTimeout(2500); };
    const ls = k => pg.evaluate(k => localStorage.getItem(k), k);
    const mine = async () => JSON.parse(await ls('ml_mystyles') || '[]');
    const menu = async () => { await pg.evaluate(() => { const c = document.querySelector('#cartNav,#cartNavL,#cartNavP'); if(c && !document.getElementById('shopMenu')) c.click(); }); await pg.waitForTimeout(600);
      if(!(await pg.$('#shopMenuEl'))) { await pg.click('#shopMenu'); await pg.waitForTimeout(500); } };
    const advanced = async () => { await pg.evaluate(() => { const b = document.getElementById('smBg'); if(b) b.click(); }); await pg.waitForTimeout(400);
      await pg.evaluate(() => document.querySelector('#setNav,#setNavL,#setNavP').click()); await pg.waitForTimeout(700); await pg.click('#optLook'); await pg.waitForTimeout(700); };
    const srv = () => pg.evaluate(() => ({ docs:window.__srv.docs, writes:window.__srv.writes, refused:window.__srv.listensRefused || 0 }));

    /* SUPERSEDED by v3.48: "On this phone only" styles are gone — the household found them doing what styles do. Sections 1–4
       now protect: a slot still becomes a style, once, without the start slot (now a style of the LIST, named after its maker);
       the starting points and Factory default are offered (now on Settings › Look › Manage styles); a saved style is followed;
       the ⋯ menu wears a style; a starting point is the phone's own look; Delete takes a style away. */
    const listStyles = async () => { const c = JSON.parse(await ls('ml_cache_v101') || '{}'); return (((c.looks || {})['#styles'] || {}).list || []); };
    const stylesPage = async () => { await pg.evaluate(() => { const b = document.getElementById('smBg'); if(b) b.click(); }); await pg.waitForTimeout(400);
      await pg.evaluate(() => document.querySelector('#setNav,#setNavL,#setNavP').click()); await pg.waitForTimeout(700);
      await pg.evaluate(() => { const b = document.getElementById('lookBack'); if(b) b.click(); }); await pg.waitForTimeout(400); /* Settings reopens on the page it was left on */ await pg.click('#optStyles'); await pg.waitForTimeout(700); };
    /* 1. the slots move over; the start slot is gone */
    const SLOTS = [{ ml_theme:'dark', ml_linew:'bold', ml_fill_v141:'1' }, null, null, { ml_theme:'dark', ml_linew:'bold', ml_fill_v141:'1' }, { __preset:'Market', ml_theme:'light' }];
    await mk({ extra:`localStorage.setItem("ml_appslots", ${JSON.stringify(JSON.stringify(SLOTS))}); localStorage.setItem("ml_appstart","0"); localStorage.setItem("ml_theme","light");` });
    let m = (await listStyles()).filter(x => !['Market', 'Bold'].includes(x.name));
    ok('a look saved in a slot became a style (v3.48: of the list, named after who saved it), once (a copy and a curated look are not moved)', m.length === 1 && m[0].name === 'O 1' && m[0].by === 'O' && m[0].keys.ml_linew === 'bold' && m[0].keys.ml_theme === 'dark' && await ls('ml_appslots') === null, JSON.stringify(m));
    ok('…once (ml_appmig347), and the start slot is gone: the cold start did not put slot 1 back on', await ls('ml_appmig347') === '1' && await ls('ml_appstart') === null && await ls('ml_theme') === 'light', JSON.stringify({ t:await ls('ml_theme'), s:await ls('ml_appstart') }));

    /* 2. the Styles page */
    await stylesPage();
    /* SUPERSEDED by v3.74 (the household had the ready looks removed): "Start from" and its five starting points, and Factory
       default, became one "Reset look" button. Still protects: the slot style is listed, nothing is "on this phone only", no slot grid. */
    const lp = await pg.evaluate(() => ({ rows:[...document.querySelectorAll('.stylerow')].map(x => x.textContent.trim()), local:!!document.querySelector('#styleSaveLocal,.stylelocal'), reset:!!document.querySelector('#styleReset'),
      gone:!document.querySelector('[data-preset],#optAppFactory,.optrow-slots'), slots:document.querySelectorAll('[data-app-use],[data-app-save],[data-app-starthere]').length }));
    ok('the Styles page: Reset look, no starting points; the slot style is listed; nothing "on this phone only"; no slot grid', lp.reset && lp.gone && lp.rows.some(r => /^O 1/.test(r)) && !lp.local && lp.slots === 0, JSON.stringify(lp));
    answer = 'Phone look';
    await pg.evaluate(() => document.getElementById('styleSave').click()); await pg.waitForTimeout(800);
    const pl = (await listStyles()).find(x => x.name === 'Phone look');
    ok('"Save my look as a style" makes a style of the list, and the phone follows it', !!pl && JSON.parse(await ls('ml_mystyle')).id === pl.id && await ls('ml_mystyles') === null, JSON.stringify((await listStyles()).map(s => s.name)));

    /* 3. the ⋯ menu */
    await pg.reload({ waitUntil:'domcontentloaded' }); await pg.waitForTimeout(2200);
    await menu();
    const chips = await pg.evaluate(() => [...document.querySelectorAll('#shopMenuEl .smstylerow [data-style-use]')].map(b => ({ t:b.textContent.trim(), local:b.classList.contains('stylelocal') })));
    ok('the ⋯ menu shows the list\'s styles, none marked "on this phone only"', chips.length === 4 && chips.map(c => c.t.replace(/^★ /, '')).join() === 'Market,Bold,O 1,Phone look' && !chips.some(c => c.local), JSON.stringify(chips));
    const slotId = (await listStyles()).find(s => s.name === 'O 1').id;
    await pg.evaluate(id => document.querySelector(`#shopMenuEl [data-style-use="${id}"]`).click(), slotId); await pg.waitForTimeout(2800);
    ok('tapping it wears it (and the phone follows it)', await ls('ml_theme') === 'dark' && await ls('ml_linew') === 'bold' && JSON.parse(await ls('ml_mystyle')).id === slotId, JSON.stringify({ th:await ls('ml_theme'), my:await ls('ml_mystyle') }));

    /* 4. a look of its own, then a delete. SUPERSEDED by v3.74: a starting point used to make the own look; a setting changed by
       hand does it now. Still protects: a phone's own look follows no style, and the menu says so. */
    await pg.evaluate(() => { const b = document.getElementById('smBg'); if(b) b.click(); localStorage.setItem('ml_accent', 'black'); }); await pg.reload({ waitUntil:'domcontentloaded' }); await pg.waitForTimeout(2800);
    ok('a look changed by hand is kept as this phone\'s own', await ls('ml_accent') === 'black' && await ls('ml_linew') === 'bold', JSON.stringify({ acc:await ls('ml_accent'), lw:await ls('ml_linew') }));
    await menu();
    const own = await pg.evaluate(() => [...document.querySelectorAll('#shopMenuEl .smstylerow .colbtn')].map(b => b.textContent.trim() + (b.classList.contains('on') ? '*' : '')));
    ok('…and the menu lights "Your own"', own.includes('Your own*'), JSON.stringify(own));
    await stylesPage();
    await pg.evaluate(id => document.querySelector(`[data-style-del="${id}"]`).click(), slotId); await pg.waitForTimeout(700);
    m = await listStyles();
    ok('Delete takes a style away', !m.some(x => x.id === slotId) && m.some(x => x.name === 'Phone look'), JSON.stringify(m.map(s => s.name)));

    const own1 = async name => { await pg.evaluate(() => localStorage.setItem('ml_accent', 'green')); await menu(); await saveOwn(pg, '#shopMenuEl', name); };   // a look changed by hand, then saved
    /* v3.74: "＋ Save mine" is gone; a changed look keeps itself as "Your own", whose menu saves it as a style */
    const saveOwn = async (p, root, name) => { const c = async q => { await p.evaluate(q => document.querySelector(q).click(), root + q); await p.waitForTimeout(400); };
      await c(' [data-style-own]'); await c(' [data-own="save"]'); await p.evaluate(({ q, name }) => { document.querySelector(q).value = name; }, { q:root + ' [data-own-name]', name }); await c(' [data-own="go"]'); await p.waitForTimeout(800); };

    /* 5. records: the owner's phone moves the styles and claims _list */
    await mk({ uid:'uO', me:'O', srv:{ 'lists/v101':DOC() }, cache:DOC() });
    let s = await srv();
    const recM = s.docs['lists/v101/styles/m'], recB = s.docs['lists/v101/styles/b'], meta = s.docs['lists/v101/styles/_list'];
    ok('the owner\'s phone moves the list\'s styles into records: its own with its account, another\'s with none', recM && recM.uid === 'uO' && recM.name === 'Market' && recB && recB.uid === '' && recB.by === 'P', JSON.stringify({ recM, recB }));
    ok('…and claims styles/_list with its account, the default kept', meta && meta.owner === 'uO' && meta.def === 'm' && meta.ownerName === 'O', JSON.stringify(meta));
    await own1('Owner new');
    s = await srv();
    const nw = Object.entries(s.docs).find(([k, d]) => /^lists\/v101\/styles\//.test(k) && d.name === 'Owner new');
    const L = s.docs['lists/v101'];
    ok('a new style is one record, made by the saver\'s account; the list record\'s styles are left alone', nw && nw[1].uid === 'uO' && nw[0] === 'lists/v101/styles/' + nw[1].id && !JSON.stringify((L.looks || {})['#styles'] || {}).includes('Owner new'), JSON.stringify(nw));

    await advanced();
    const orow = await pg.evaluate(() => [...document.querySelectorAll('.stylerow')].map(r => ({ n:r.querySelector('.stylename').textContent.trim(), b:[...r.querySelectorAll('button')].map(b => b.textContent.trim()).join() })));
    ok('…the owner\'s phone (its account owns _list) can change anyone\'s style and make any one the default', orow.length === 3 && orow.find(r => /^Bold/.test(r.n)).b === 'Make default,Update,Delete' && orow.find(r => /Market/.test(r.n)).b === 'Update,Delete' && !(await pg.$('#lookAllWho')), JSON.stringify(orow));

    /* 6. records: another member's phone */
    const recs = {}; Object.keys(s.docs).filter(k => /^lists\/v101\/styles\//.test(k)).forEach(k => recs[k] = s.docs[k]);
    await mk({ uid:'uP', me:'P', srv:Object.assign({ 'lists/v101':DOC() }, recs), cache:DOC() });
    const n0 = (await srv()).writes.length;
    await own1('P style');
    s = await srv();
    const pw = s.writes.slice(n0).filter(w => /\/styles\//.test(w.path));
    ok('another member\'s phone moves nothing and claims nothing; its new style is a record with its own account', pw.length === 1 && pw[0].data.name === 'P style' && pw[0].data.uid === 'uP', JSON.stringify(pw.map(w => [w.path, w.data.uid])));
    await advanced();
    const rows = await pg.evaluate(() => [...document.querySelectorAll('.stylerow')].map(r => ({ n:r.querySelector('.stylename').textContent.trim(), b:[...r.querySelectorAll('button')].map(b => b.textContent.trim()) })));
    const rowOf = n => (rows.find(r => r.n.indexOf(n) >= 0) || { b:['?'] }).b.join();
    ok('…it can change its own style only: not Bold (made by "P" before v3.47, no account) nor the owner\'s, and never Make default', rowOf('P style') === 'Update,Delete' && rowOf('Bold') === '' && rowOf('Owner new') === '' && rows.every(r => !r.b.includes('Make default')) && !!(await pg.$('#lookAllWho')), JSON.stringify(rows));

    /* a style arriving from another phone while someone types (lesson 95) */
    await pg.reload({ waitUntil:'domcontentloaded' }); await pg.waitForTimeout(2200);
    await pg.evaluate(() => document.querySelector('#cartNav,#cartNavL,#cartNavP').click()); await pg.waitForTimeout(700);   // the reload reopened Settings
    const pill = pg.locator('.pill[data-pill="i1"]').first(); const bb = await pill.boundingBox();
    await pg.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await pg.mouse.down(); await pg.waitForTimeout(750); await pg.mouse.up(); await pg.waitForTimeout(700);
    await pg.evaluate(() => document.getElementById('editNote').focus()); await pg.keyboard.type('Sem');
    await pg.evaluate(() => window.__srv.set('lists/v101/styles/zz', { id:'zz', name:'Arrived', keys:{ ml_fill_v141:'1' }, at:Date.now(), by:'O', uid:'uO' }));
    await pg.waitForTimeout(600); await pg.keyboard.type('i');
    const typing = await pg.evaluate(() => ({ id:document.activeElement && document.activeElement.id, v:(document.getElementById('editNote') || {}).value }));
    ok('a style arriving from another phone never redraws under a field being typed in', typing.id === 'editNote' && typing.v === 'Semi', JSON.stringify(typing));

    /* 7. refused records: the v3.46 storage */
    await mk({ uid:'uO', me:'O', srv:{ 'lists/v101':DOC() }, cache:DOC(), refuseStyles:true });
    await own1('Kept old');
    s = await srv();
    const L7 = s.docs['lists/v101'], refusedBefore = s.refused;
    ok('where the records are refused (rules not published) a style is kept in the list record, as in v3.46', ((L7.looks || {})['#styles'] || { list:[] }).list.some(x => x.name === 'Kept old') && !Object.keys(s.docs).some(k => /\/styles\//.test(k)), JSON.stringify(Object.keys(s.docs)));
    await pg.waitForTimeout(1200);
    ok('…and the refused listener is not asked again on every change of the list', (await srv()).refused === refusedBefore && refusedBefore === 1, `${refusedBefore} → ${(await srv()).refused}`);

    /* 8. the source */
    const rules = fs.readFileSync(path.join(ROOT, 'firebase/firestore.rules'), 'utf8'), src = fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8');
    const blk = (rules.match(/match \/styles\/\{sid\} \{[\s\S]*?allow delete: if false;\s*\}/) || [''])[0];
    ok('the rules: styles readable by members; a style made only as one\'s own (or nobody\'s), its uid never changes, changed by its account or the owner; _list owner-only; never deleted',
      /allow get, list: if memberOf\(code\)/.test(blk) && /request\.resource\.data\.uid == request\.auth\.uid \|\| request\.resource\.data\.uid == ''/.test(blk)
      && /request\.resource\.data\.uid == resource\.data\.get\('uid', ''\)/.test(blk) && /isOwner\(\)/.test(blk) && /d\.owner == request\.auth\.uid/.test(blk) && /ownerLeft\(\)/.test(blk), blk.length);
    ok('ml_mystyles is in both exclude lists; the start slot code is gone', ['APP_EXCLUDE_BOOT', 'APP_EXCLUDE'].every(n => { const x = src.match(new RegExp('const ' + n + ' = (/.*/);')); return x && x[1].includes('ml_mystyles$'); })
      && !/function (appSlots|saveAppSlot|useAppSlot|migrateAppSlots163)\b|applyStartSlot/.test(src), '');
  } catch (e) { errors.push('SUITE ' + (e && e.stack || e)); }
  finally { if(browser) await browser.close(); }
  ok('no console error', errors.length === 0, errors.slice(0, 4).join(' | '));
  let fail = 0; results.forEach(([n, c, x]) => { if(!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  → ' + x)); });
  console.log(fail ? `${fail} FAILED of ${results.length}` : `ALL ${results.length} PASSED`); process.exit(fail ? 1 : 0);
})();
