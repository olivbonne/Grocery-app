/* v3.83 (the household, 26 December 2026): "The bottom bar still not fixed to the bottom and recently is moving to middle of screen while scrolling. Also setting
   doesn't allow me to cover the bottom of screen, there is a thin line below the bottom bar showing behind background. Also transparency doesn't look it does anything".

   WHAT THESE CHECKS HAVE TO PROVE:
   - the page no longer asks an iPhone to shrink the window for the keyboard (Android still does);
   - an iPhone whose window stays short once the keyboard is gone: the bar, the "+", the wallpaper and a sheet reach the real foot of the screen, and go back by
     themselves when the window is whole; it is written in the Screen log; nothing of the kind while someone types, on another device, or for a small change (Safari's bars);
   - Down at its end puts the bar on the edge, with an iPhone's 34px foot and without; the "+" stays 12px above it;
   - Transparency says 0% when solid as designed; + makes a bar more see-through at every step, from the first; at 100% nothing of it is left, frosting included;
     the same for the search bar, the top bar, the sliders and a tile of one's own; what was stored keeps its meaning; Darker/Lighter alone changes a bar. */
/* v3.89: the + is a round button beside the bar now (v389b.js). SUPERSEDED by v3.89 only as the default: the wide button over the list is still a choice
   (ml_addpos), so it is chosen here and every check of it below still counts. */
const { openSettings } = require('./_nav.js');   // SUPERSEDED by v3.96: Settings is in the ⋯, no longer a tab of the bottom bar
const { chromium } = require(require.resolve('playwright', { paths: [__dirname, '/opt/node22/lib/node_modules', '/tmp'] }));
const STUB = `export const initializeApp=()=>({});export const getFirestore=()=>({});
export const initializeFirestore=()=>({});export const persistentLocalCache=()=>({});
export const persistentMultipleTabManager=()=>({});export const doc=()=>({});
export const onSnapshot=()=>()=>{};export const setDoc=async()=>{};export default {};`;
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.3 Mobile/15E148 Safari/604.1';
const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
(async () => {
  const [port, out] = process.argv.slice(2); const errors = []; let browser;
  try {
    browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); let ctx = null, pg = null;
    const mk = async (extra, ua) => { if (ctx) await ctx.close(); ctx = await browser.newContext({ viewport: { width: 428, height: 879 }, serviceWorkers: 'block', ...(ua ? { userAgent: ua } : {}) });
      await ctx.route('**/firebasejs/**', r => r.fulfill({ status: 200, contentType: 'text/javascript', body: STUB }));
      pg = await ctx.newPage(); pg.setDefaultTimeout(9000);
      pg.on('console', m => { if (m.type() !== 'error') return; const t = m.text(); if (/Failed to load resource|Content Security Policy/i.test(t)) return; errors.push(t.slice(0, 160)); });
      pg.on('pageerror', e => errors.push('PAGEERR ' + e.message));
      await pg.addInitScript(`(() => { if(localStorage.getItem("ml_me")) return; const items = Array.from({ length:60 }, (_, i) => ({ id:"i"+i, name:"Thing "+i, cat:i%2?"fresh":"bakery", qty:1, weight:"", checked:false, tags:[] }));
        localStorage.setItem("ml_cache_v101", JSON.stringify({ items, buyAgain:[], baTomb:{}, stores:[], storeMeta:{}, members:["O"], name:"Groceries", v:2, mv:2 })); localStorage.setItem("ml_lists", JSON.stringify([{code:"v101",name:"Groceries"}]));
        localStorage.setItem("ml_lastlist","v101"); localStorage.setItem("ml_addpos","center"); localStorage.setItem("ml_me","O"); localStorage.setItem("ml_shop","1"); localStorage.setItem("ml_appmig163","1"); localStorage.setItem("ml_onb", JSON.stringify({done:1})); localStorage.setItem("ml_installhint","1");
        localStorage.setItem("ml_store","home"); localStorage.setItem("ml_theme","light"); localStorage.setItem("ml_wall","wall-4"); ${extra || ''} })()`);
      await pg.goto(`http://127.0.0.1:${port}/index.html?list=v101`, { waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(1800); };
    const shot = async n => { if (out) await pg.screenshot({ path: out.replace(/\.png$/, `-${n}.png`) }); };
    /* how far each is from the foot of a full screen of 879 */
    const foot = () => pg.evaluate(() => { const r = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().bottom) : null; }, b = document.querySelector('.bottomnav').getBoundingClientRect(), f = document.querySelector('#shopAddFabWrap');
      return { bar: Math.round(b.bottom), gap: f ? Math.round(b.top - f.getBoundingClientRect().bottom) : null, wall: innerHeight - parseFloat(getComputedStyle(document.body, '::before').bottom), short: document.documentElement.style.getPropertyValue('--short'), sheet: r('.sheet') }; });
    const log = () => pg.evaluate(() => JSON.parse(localStorage.getItem('ml_stucklog') || '[]').filter(e => /^short/.test(e.src)));
    const size = async (h, w = 428, ms = 900) => { await pg.setViewportSize({ width: w, height: h }); await pg.waitForTimeout(ms); };
    const vp = () => pg.evaluate(() => document.querySelector('meta[name="viewport"]').content);

    /* ── A. the keyboard's window ── */
    await mk('', IPHONE); ok('an iPhone is not asked to shrink the window for the keyboard', !/interactive-widget/.test(await vp()) && /viewport-fit=cover/.test(await vp()), await vp());
    const f0 = await foot(); await pg.evaluate(() => scrollTo(0, 400)); await size(455); const f1 = await foot(); await shot('short');
    ok('a window left short: the bar, the "+" and the wallpaper are at the real foot of the screen', f0.bar === 869 && f1.bar === 869 && f1.gap === 12 && f1.wall === 879 && f1.short === '424px', JSON.stringify([f0, f1]));
    const vp1 = await vp(); ok('…the page has not moved, and its viewport line is as it was', await pg.evaluate(() => Math.round(scrollY)) === 400 && !/minimum-scale/.test(vp1), vp1);
    const l1 = await log(); ok('…and the Screen log says so, once', l1.length === 1 && l1[0].gap === 424 && l1[0].healed === false && l1[0].ih === 455, JSON.stringify(l1).slice(0, 300));
    await pg.evaluate(() => scrollTo(0, 900)); await pg.waitForTimeout(500); const f2 = await foot(); ok('…it stays there while the page scrolls, with nothing more in the log', f2.bar === 869 && (await log()).length === 1, JSON.stringify(f2));
    await pg.evaluate(() => document.querySelector('#listSwitch').click()); await pg.waitForTimeout(600); const f3 = await foot(); ok('…and a slider opened then reaches the foot too', f3.sheet === 879, JSON.stringify(f3)); await pg.evaluate(() => { const b = document.querySelector('.sheet-bg'); if (b) b.click(); }); await pg.waitForTimeout(400);
    await size(879); const f4 = await foot(); ok('the window whole again: everything as before', f4.bar === 869 && f4.short === '' && f4.wall === 879 && f4.gap === 12, JSON.stringify(f4));
    await size(779); const f5 = await foot(); ok('a small change (Safari\'s own bars) is left alone', f5.short === '' && f5.bar === 769 && (await log()).length === 1, JSON.stringify(f5)); await size(879);
    await size(381, 879); await size(879); const f6 = await foot(); ok('turned on its side and back: nothing moved', f6.short === '' && f6.bar === 869, JSON.stringify(f6));
    await pg.locator('#shopAddFab').click(); await pg.waitForTimeout(900); await pg.locator('#mainInput').click(); await pg.waitForTimeout(600); await size(455); const f7 = await foot();
    ok('while someone types, the short window is the keyboard\'s: nothing moves', f7.short === '' && await pg.evaluate(() => document.activeElement.id) === 'mainInput' && (await log()).length === 1, JSON.stringify([f7, await pg.evaluate(() => (document.activeElement || {}).id)]));
    await mk(''); await size(455); ok('another device with a shorter window is left alone', (await foot()).short === '' && (await foot()).bar === 445, JSON.stringify(await foot()));
    await mk('', IPHONE.replace(/iPhone; CPU iPhone OS 18_7 like Mac OS X/, 'Linux; Android 15; Pixel 9')); ok('Android is still asked to make room for the keyboard', /interactive-widget=resizes-content$/.test(await vp()), await vp());

    /* ── B. Down, to the edge ── */
    await mk('localStorage.setItem("ml_navy","40"); localStorage.setItem("ml_navw","440"); localStorage.setItem("ml_navr","2");', IPHONE); const cdp = await ctx.newCDPSession(pg);
    const edge = async b => { await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom: b } }); await pg.evaluate(() => window.dispatchEvent(new Event('resize'))); await pg.waitForTimeout(400); return foot(); };
    const e34 = await edge(34); await shot('edge'); const e0 = await edge(0);
    ok('Down at 40 puts the bar on the edge of an iPhone, its outline just past it; the "+" keeps its 12px', e34.bar === 880 && e34.gap === 12, JSON.stringify(e34)); ok('…and on the edge of a phone with no foot, not below it', e0.bar === 880 && e0.gap === 12, JSON.stringify(e0));
    await edge(34); await size(455); const es = await foot(); ok('…also in a window left short', es.bar === 880, JSON.stringify(es)); await size(879);
    await mk('localStorage.setItem("ml_navy","38");', IPHONE); ok('one step less is still 38px down', (await foot()).bar === 879 - 10 + 38, JSON.stringify(await foot()));

    /* ── C. Transparency ── */
    const alpha = s => pg.evaluate(s => { const c = getComputedStyle(document.querySelector(s)), m = /[,/] *([\d.]+)\)$/.exec(c.backgroundColor), rgb = /^(rgba|color)/.test(c.backgroundColor); return { a: rgb && m ? +(+m[1]).toFixed(3) : 1, blur: c.backdropFilter, bg: c.backgroundColor }; }, s);
    const bars = async () => { await openSettings(pg, true); await pg.waitForTimeout(500); await pg.evaluate(() => document.querySelector('.optsect[data-sect="Look"]').click()); await pg.waitForTimeout(400); await pg.evaluate(() => document.querySelector('#optLook').click()); await pg.waitForTimeout(500); };
    const area = async a => { await pg.evaluate(a => document.querySelector(`[data-lk-area="${a}"]`).click(), a); await pg.waitForTimeout(400); };
    const press = async (sel, n = 1) => { for (let i = 0; i < n; i++) { await pg.evaluate(s => document.querySelector(s).click(), sel); await pg.waitForTimeout(90); } await pg.waitForTimeout(250); };
    const says = sel => pg.evaluate(s => document.querySelector(s).parentElement.querySelector('.numval').textContent, sel), plus = k => `[data-opt-bara="${k}|-1"]`, minus = k => `[data-opt-bara="${k}|1"]`;
    await mk(); await bars(); await area('bars'); await pg.evaluate(() => { const e = document.querySelector('[data-opt-bara^="nav"]'); e.scrollIntoView({ block: 'center' }); });
    for (const [k, sel] of [['nav', '.bottomnav'], ['top', '.topfix']]) { const s0 = await says(plus(k)), a = [await alpha(sel)]; const order = await pg.evaluate(k => [...document.querySelector(`[data-opt-bara^="${k}"]`).parentElement.children].map(e => e.textContent).join(), k);
      await press(plus(k)); a.push(await alpha(sel)); const s1 = await says(plus(k)); await press(plus(k), 9); a.push(await alpha(sel)); if (k === 'nav') await shot('half'); await press(plus(k), 10); a.push(await alpha(sel)); const s2 = await says(plus(k)); if (k === 'nav') await shot('clear');
      ok(`${k}: 0% as designed; + is more see-through from the first press; at 100% the bar's colour and frosting are gone`, s0 === '0%' && s1 === '5%' && s2 === '100%' && order === '−,0%,+' && a[0].a > a[1].a && a[1].a > a[2].a && a[2].a > a[3].a && a[3].a === 0 && /blur\(0(px)?\)/.test(a[3].blur) && a[0].blur === a[2].blur, JSON.stringify([s0, s1, s2, order, a]));
      await press(minus(k), 20); const z = await alpha(sel); ok('…and − brings it back exactly', z.bg === a[0].bg && z.blur === a[0].blur && await says(plus(k)) === '0%', JSON.stringify(z)); }
    await press(plus('srch'), 6); const sp = await says(plus('srch')); await pg.evaluate(() => document.querySelector('#cartNav,#cartNavP').click()); await pg.waitForTimeout(700); const sa = await alpha('.addpill'); ok('the search bar the same', sp === '30%' && sa.a > .3 && sa.a < .5, JSON.stringify([sp, sa]));
    const kept = await pg.evaluate(() => localStorage.getItem('ml_srchbara')); ok('…stored as before, as how solid it is', kept === '70', kept);
    await bars(); await area('sheets'); const steps = () => pg.evaluate(() => [...document.querySelectorAll('.optrow-col')].filter(e => e.getClientRects().length).map(e => e.querySelector('.optlabel').textContent.trim() + ':' + e.querySelectorAll('.colstep').length + (e.querySelector('.colgrid .on') ? e.querySelector('.colgrid .on').textContent.trim() : '')).join());
    const st0 = await steps(); await press('[data-opt-lk-edit-bg="green"]'); const st1 = await steps(); await press('[data-opt-lk-edit-bg="auto"]'); ok('Darker and Lighter show only where there is a colour to change (on Auto they did nothing)', !/:2/.test(st0) && /^Background:2/.test(st1), JSON.stringify([st0, st1]));
    const lp = '[data-opt-num="lk_edit_alpha"][data-opt-delta="-1"]'; const l0 = await says(lp); await press(lp, 4); const l2 = await says(lp), lo = await pg.evaluate(() => [...document.querySelector('[data-opt-num="lk_edit_alpha"]').parentElement.children].map(e => e.textContent).join());
    ok('the sliders the same', l0 === '0%' && l2 === '20%' && lo === '−,20%,+' && await pg.evaluate(() => localStorage.getItem('ml_lk_edit_alpha')) === '80', JSON.stringify([l0, l2, lo]));
    await mk('localStorage.setItem("ml_lk_edit_alpha","0");'); await pg.evaluate(() => document.querySelector('#listSwitch').click()); await pg.waitForTimeout(600); const sh = await alpha('.sheet'); ok('…a slider at 100% has no colour and no frosting', sh.a === 0 && /blur\(0(px)?\)/.test(sh.blur), JSON.stringify(sh));
    await mk('localStorage.setItem("ml_navbar","#1E6FD9"); localStorage.setItem("ml_navbara","60"); localStorage.setItem("ml_topbarshade","-3"); localStorage.setItem("ml_tiles", JSON.stringify([{id:"t1",label:"Hi",emoji:"",act:"add",x:0,y:0,w:0,h:0,r:0,col:"auto",alpha:5,shade:0}]));');
    const c1 = await alpha('.bottomnav'), c2 = await alpha('.topfix'); ok('a colour and strength chosen before look as they did', c1.bg === 'rgba(30, 111, 217, 0.6)', c1.bg); ok('Darker on its own changes a bar left on Auto', c2.a === 1 && c2.bg !== 'rgb(246, 242, 231)', c2.bg);
    await bars(); await area('bars'); const tp = '[data-tile-alpha="t1|-1"]'; await press(tp); const t1 = await says(tp); await press(tp); const t2 = await says(tp); ok('a tile of your own goes to 100% and stays there (it jumped back to solid)', t1 === '100%' && t2 === '100%', JSON.stringify([t1, t2]));
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  ok('no console errors anywhere in the run', errors.length === 0, JSON.stringify(errors.slice(0, 5)));
  if (browser) await browser.close();
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
