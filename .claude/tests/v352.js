/* v3.52 — the household (December 2026): "In version 3.51 all my styles have disappeared" — they had been saved on the Sandbox
   list, and each list kept its own. "If I define a style, the style applies to all the lists."

   WHAT THESE CHECKS HAVE TO PROVE:
   - the pure library (js/stylesync.js): a newer copy wins, a tombstone removes, the default moves with its time, at most 16;
   - opening Groceries (no styles of its own) shows the styles saved on Sandbox, with the same default, and writes them into
     Groceries' record — so the other phones on Groceries see them too — with the same look-for-every-phone (same version:
     nothing is put on again);
   - a style saved on Groceries reaches Sandbox the next time Sandbox is opened;
   - a style deleted on one list stays deleted on the other; a new default on one list is the default on the other;
   - while the styles records are refused (the v3.47 rules not published), all of this works in the list record;
   - no console error.
   The database is a stub that keeps its documents across reloads (sessionStorage); the records of styles are refused. */
const fs = require('fs'), path = require('path');
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const ROOT = path.resolve(__dirname, '..', '..');
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const T = 1765000000000, MKT = { ml_fill_v141: "1", ml_fill: "empty" }, BOLD = { ml_fill_v141: "1", ml_linew: "bold" };
const SANDBOX_LOOKS = { '#styles': { at: T, by: 'O', def: 'm', list: [{ id: 'm', name: 'Market', keys: MKT, at: T, by: 'O' }, { id: 'b', name: 'Bold', keys: BOLD, at: T, by: 'O' }] }, '*': { at: T, keys: MKT, by: 'O' } };
const base = (name, looks) => Object.assign({ items: [], buyAgain: [], baTomb: {}, stores: [], storeMeta: {}, members: ['O'], name, v: 2 }, looks ? { looks } : {});
const FSTUB = `const S = window.__srv || (window.__srv = (() => { let d = null; try{ d = JSON.parse(sessionStorage.getItem("t_srv") || "null"); }catch(e){}
  return { docs: d || {}, subs: [] }; })());
const keep = () => { try{ sessionStorage.setItem("t_srv", JSON.stringify(S.docs)); }catch(e){} };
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
const deny = () => Object.assign(new Error('Missing or insufficient permissions.'), { code:'permission-denied' });
const refused = p => /\\/styles(\\/|$)/.test(p);
export function onSnapshot(r, a, b, c){ const fns=[a,b,c].filter(f=>typeof f==='function'), cb=fns[0], err=fns[1];
  if(refused(r.path)){ setTimeout(()=>{ if(err) err(deny()); }, 0); return ()=>{}; }
  const s={ r, cb }; S.subs.push(s); setTimeout(()=>{ if(S.subs.includes(s)) cb(snapOf(r)); }, 0); return ()=>{ S.subs = S.subs.filter(x=>x!==s); }; }
export async function setDoc(r, d){ if(refused(r.path)) throw deny(); S.docs[r.path]=J(d); keep(); fire(); }
export function writeBatch(){ const ops=[]; return { set(r,d){ ops.push([r,d]); }, async commit(){ if(ops.some(([r])=>refused(r.path))) throw deny(); ops.forEach(([r,d])=>{ S.docs[r.path]=J(d); }); keep(); fire(); } }; }
export default {};`;
const AUTHSTUB = `export const indexedDBLocalPersistence={}, browserLocalPersistence={};
const A={ currentUser:null }; export function initializeAuth(){ return A; }
export function onAuthStateChanged(a,f){ setTimeout(()=>f(null),0); return ()=>{}; }
export async function signInAnonymously(){ throw Object.assign(new Error('x'),{code:'auth/offline'}); }`;

(async () => {
  /* ── 1. the pure library ─────────────────────────────────────────── */
  const m = await import(path.join(ROOT, 'js/stylesync.js'));
  let L = m.libFold(m.libEmpty(), SANDBOX_LOOKS['#styles'], SANDBOX_LOOKS['*']);
  let w = m.libWant(L);
  ok('library: a list\'s styles, its default (timed by the styles before v3.52) and its look-for-every-phone go in', JSON.stringify(w.list.map(s => s.id)) === '["m","b"]' && w.def === 'm' && w.defAt === T && L.star && L.star.at === T, JSON.stringify({ w, star: L.star }));
  const L2 = m.libFold(L, { list: [{ id: 'm', name: 'Market', keys: { x: '1' }, at: T - 5 }, { id: 'b', name: 'Bold 2', keys: BOLD, at: T + 9 }] });
  ok('…an older copy does not win, a newer one does; the input is left alone', L2.list.m.keys === MKT && L2.list.b.name === 'Bold 2' && L.list.b.name === 'Bold', JSON.stringify(L2.list));
  const L3 = m.libFold(L2, { tomb: { m: T + 1 }, def: 'b', defAt: T + 2 });
  ok('…a tombstone removes it; a later default moves', !L3.list.m && m.libWant(L3).def === 'b' && m.libWant(L3).tomb.m === T + 1, JSON.stringify(m.libWant(L3)));
  let many = m.libEmpty(); for (let k = 0; k < 20; k++) many = m.libFold(many, { list: [{ id: 's' + k, name: 'S' + k, keys: {}, at: T + k }] });
  const wm = m.libWant(many);
  ok('…at most 16 styles, the newest kept', wm.list.length === 16 && wm.list[0].id === 's4' && wm.list[15].id === 's19', JSON.stringify(wm.list.map(s => s.id)));
  ok('…sameStyles: a list that already holds them needs no write; one that differs does', m.sameStyles({ def: 'm', defAt: T, tomb: {}, list: SANDBOX_LOOKS['#styles'].list }, w) && !m.sameStyles(undefined, w) && !m.sameStyles({ def: 'b', defAt: T, tomb: {}, list: SANDBOX_LOOKS['#styles'].list }, w), '');

  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: /firebase-auth\.js/.test(r.request().url()) ? AUTHSTUB : FSTUB }));
    const pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
    pg.on('console', x => { if (x.type() !== 'error') return; const t = x.text(); if (/Failed to load resource|Content Security Policy/i.test(t)) return; errors.push(t.slice(0, 160)); });
    pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
    let nextName = 'Cozy'; pg.on('dialog', d => d.type() === 'prompt' ? d.accept(nextName) : d.accept());
    await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return;
      sessionStorage.setItem("t_srv", JSON.stringify({ "lists/v101": ${JSON.stringify(base('Groceries'))}, "lists/v202": ${JSON.stringify(base('Sandbox', SANDBOX_LOOKS))} }));
      localStorage.setItem("ml_cache_v101", JSON.stringify(Object.assign(${JSON.stringify(base('Groceries'))}, { mv:2 })));
      localStorage.setItem("ml_cache_v202", JSON.stringify(Object.assign(${JSON.stringify(base('Sandbox', SANDBOX_LOOKS))}, { mv:2 })));
      localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"},{code:"v202",name:"Sandbox"}])); localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_me","O"); if(localStorage.getItem("ml_optcoll")===null) localStorage.setItem("ml_optcoll","[]");
      localStorage.setItem("ml_lookall", "${T}");   /* this phone already took Sandbox's look-for-every-phone */
      localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_appmig348","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_fill_v141","1"); localStorage.setItem("ml_installhint","1"); })()`);
    const open = async code => { await pg.evaluate(c => { sessionStorage.removeItem('ml_backto'); localStorage.setItem('ml_lastlist', c); }, code).catch(() => {}); /* the app opens the list it was last on (a ?list= link alone is a join) */ await pg.goto(`http://127.0.0.1:${port}/index.html?list=${code}`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(2200); };
    const srv = code => pg.evaluate(c => { const d = JSON.parse(sessionStorage.getItem('t_srv'))['lists/' + c] || {}; const S = (d.looks || {})['#styles'] || {}; return { ids: (S.list || []).map(s => s.name), def: S.def || '', tomb: S.tomb || {}, star: ((d.looks || {})['*'] || {}).at || 0 }; }, code);
    const chips = () => pg.evaluate(() => [...(document.querySelector('.stylechips') || document.createElement('i')).querySelectorAll('[data-style-use]')].map(b => b.textContent.trim()));
    const settings = async () => { await pg.evaluate(() => document.querySelector('#setNav,#setNavL,#setNavP,#setNavS').click()); await pg.waitForTimeout(800); };
    const stylesPage = async () => { await settings(); await pg.evaluate(() => document.getElementById('optStyles').click()); await pg.waitForTimeout(700); };
    const toShop = async () => { await pg.evaluate(() => { const b = document.querySelector('[id^="cartNav"]'); if (b) b.click(); }); await pg.waitForTimeout(700); };

    /* ── 2. Groceries shows Sandbox's styles ─────────────────────────── */
    await open('v101');
    const g1 = await srv('v101'); await settings(); const c1 = await chips();
    if (out) await pg.screenshot({ path: out.replace(/\.png$/, '-groceries.png') });
    ok('Groceries (no styles of its own) shows the styles saved on Sandbox, ★ on its default', JSON.stringify(c1) === '["★ Market","Bold"]', JSON.stringify(c1));
    ok('…and they are written into Groceries\' record, with the same default and the same look-for-every-phone', JSON.stringify(g1.ids) === '["Market","Bold"]' && g1.def === 'm' && g1.star === T, JSON.stringify(g1));
    ok('…nothing was put on again (the look-for-every-phone is the version this phone already took)', await pg.evaluate(() => localStorage.getItem('ml_lookall')) === String(T), '');

    /* ── 3. a style saved on Groceries reaches Sandbox ───────────────── */
    await pg.evaluate(() => localStorage.setItem('ml_linew', 'thin')); await open('v101'); await settings();
    /* v3.74: "＋ Save mine" is gone; a changed look keeps itself as "Your own", whose menu saves it as a style */
    const saveOwn = async (p, root, name) => { const c = async q => { await p.evaluate(q => document.querySelector(q).click(), root + q); await p.waitForTimeout(400); };
      await c(' [data-style-own]'); await c(' [data-own="save"]'); await p.evaluate(({ q, name }) => { document.querySelector(q).value = name; }, { q:root + ' [data-own-name]', name }); await c(' [data-own="go"]'); await p.waitForTimeout(800); };
    await saveOwn(pg, '.optpage', 'Cozy');
    const g2 = await srv('v101');
    ok('a style saved on Groceries is in Groceries\' record', g2.ids.includes('Cozy'), JSON.stringify(g2));
    await open('v202'); const s2 = await srv('v202'); await settings(); const c2 = await chips();
    ok('…and reaches Sandbox when Sandbox is opened (record and Style row)', s2.ids.includes('Cozy') && c2.some(x => /Cozy/.test(x)), JSON.stringify({ s2, c2 }));

    /* ── 4. a deletion on Sandbox, a new default on Groceries ────────── */
    await stylesPage();
    const del = await pg.evaluate(() => { const b = document.querySelector('[data-style-del="b"]'); if (!b) return false; b.click(); return true; }); await pg.waitForTimeout(900);
    const s3 = await srv('v202');
    ok('deleting Bold on Sandbox leaves a tombstone there', del && !s3.ids.includes('Bold') && s3.tomb.b > 0, JSON.stringify({ del, s3 }));
    await open('v101'); const g3 = await srv('v101'); await settings(); const c3 = await chips();
    ok('…and Bold is gone from Groceries too (record and Style row)', !g3.ids.includes('Bold') && !c3.some(x => /Bold/.test(x)) && g3.tomb.b > 0, JSON.stringify({ g3, c3 }));
    await stylesPage();
    const cozy = await pg.evaluate(() => { const r = JSON.parse(sessionStorage.getItem('t_srv'))['lists/v101'].looks['#styles'].list.find(s => s.name === 'Cozy'); return r && r.id; });
    const made = await pg.evaluate(id => { const b = document.querySelector(`[data-style-def="${id}"]`); if (!b) return false; b.click(); return true; }, cozy); await pg.waitForTimeout(1500);
    await open('v202'); const s4 = await srv('v202'); await settings(); const c4 = await chips();
    ok('Cozy made the default on Groceries is the default on Sandbox (★ there too)', made && s4.def === cozy && c4.some(x => x === '★ Cozy'), JSON.stringify({ made, s4, c4 }));
    if (out) await pg.screenshot({ path: out.replace(/\.png$/, '-sandbox.png') });
    const lib = await pg.evaluate(() => JSON.parse(localStorage.getItem('ml_stylelib') || 'null'));
    ok('the phone keeps one library (ml_stylelib) — never part of a look', lib && lib.list && lib.list[cozy] && !lib.list.b && /ml_stylelib/.test(fs_app), '');
  } catch (e) { errors.push('SUITE ' + (e && e.stack || e)); }
  finally { if (browser) await browser.close(); }
  ok('no console error', errors.length === 0, errors.slice(0, 4).join(' | '));
  let fail = 0; results.forEach(([n, c, x]) => { if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + n + (c ? '' : '  → ' + x)); });
  console.log(fail ? `${fail} FAILED of ${results.length}` : `ALL ${results.length} PASSED`); process.exit(fail ? 1 : 0);
})();
const fs_app = (() => { const s = require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'js/app.js'), 'utf8'); return (s.match(/const APP_EXCLUDE = \/.*\/;/) || [''])[0] + (s.match(/const APP_EXCLUDE_BOOT = \/.*\/;/) || [''])[0].replace(/ml_stylelib/, 'ml_stylelib'); })();
