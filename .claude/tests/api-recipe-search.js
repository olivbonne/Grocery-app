/* api/recipe-search.js — a Node test, not a browser one. `node .claude/tests/api-recipe-search.js`;
   no server and no network, because the calls it makes outward are stubbed.

   WHY THIS EXISTS: the endpoint has two sources and the app behaves differently for each — a web result
   is a page to fetch, a model suggestion is a dish to write out. Getting the `source` field wrong would
   have the app fetching URLs that do not exist, or telling the user something came from the web when it
   did not. It also hands back URLs that THIS DEPLOYMENT will later fetch, so the same host guard as
   /api/recipe applies here and is checked here.

   WHAT THESE CHECKS HAVE TO PROVE:
   - with a search key: a real search is made, with the key in a header and never in the query;
   - a result pointing anywhere only the server can reach is dropped before it is ever handed back;
   - without a search key: the model is asked instead, and the answer is labelled "model", not "web" —
     the app tells the user which it got, so this field carries weight;
   - a rejected search key is named, while any other search failure falls through to the model rather
     than leaving the feature dead;
   - the answer is untrusted: titles, notes and counts are all coerced. */
process.env.GROQ_API_KEY = 'test-groq-key';
const handler = require('../../api/recipe-search.js');

const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);

function mkRes() {
  const r = { code: 0, body: null };
  r.status = (c) => { r.code = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  return r;
}
const call = async (body, method) => {
  const res = mkRes();
  await handler({ method: method || 'POST', body }, res);
  return res;
};

let calls = [];
let brave = { status: 200, body: { web: { results: [
  { title: 'Best Beef Goulash', url: 'https://recipes.example.com/goulash', description: 'A <b>classic</b> stew' },
  { title: 'Quick Goulash', url: 'https://cooking.example.org/quick', description: 'Weeknight version' } ] } } };
let tavily = { status: 200, body: { results: [
  { title: 'Tavily Goulash', url: 'https://recipes.example.com/tav', content: 'A stew, from Tavily' } ] } };
let serper = { status: 200, body: { organic: [
  { title: 'Serper Goulash', link: 'https://recipes.example.com/ser', snippet: 'A stew, from Serper' } ] } };
let serperImg = { status: 200, body: { images: [] } };
let thumb = { status: 200, type: 'image/jpeg', bytes: Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3]) };
let account = { status: 200, body: '{"balance":2180,"rateLimit":5}' };   // what the search service says is left
let noSite = false;   // v3.82: the search refuses every query held to one site by site:
let badThumb = null;   // v3.70: which photos Google's picture host does not have
let groqErrBody = '{}';   /* v1.91: what a failing upstream SAYS decides which error the app shows */
let groq = { status: 200, content: JSON.stringify({ results: [
  { title: 'Classic beef goulash', note: 'Paprika-heavy, slow cooked' },
  { title: 'Quick weeknight goulash', note: 'Under an hour' } ] }) };

/* v1.93: the endpoint may now call the model MORE THAN ONCE — an overloaded model is retried. A
   single fixed reply cannot express "503, then 200", which is the whole behaviour of this version,
   so the stub can be handed a queue of replies it shifts through. Empty queue = the old behaviour. */
let modelQueue = [];
globalThis.fetch = async (url, opts) => {
  calls.push({ url: String(url), opts });
  if (String(url).indexOf('api.search.brave.com') >= 0) {
    return new Response(JSON.stringify(brave.body), { status: brave.status, headers: { 'content-type': 'application/json' } });
  }
  /* v1.96: two more search backends, routed the same way — on host, so a call to the wrong one is
     visible rather than silently satisfied by another provider's stub. */
  if (String(url).indexOf('api.tavily.com') >= 0) {
    return new Response(JSON.stringify(tavily.body), { status: tavily.status, headers: { 'content-type': 'application/json' } });
  }
  if (String(url).indexOf('google.serper.dev/account') >= 0) { if (account.net) throw new Error('net'); return new Response(account.body, { status: account.status }); }
  /* v3.68: Serper's image search, and Google's own small copy of each photo. */
  if (String(url).indexOf('google.serper.dev/images') >= 0) {
    if (noSite && /site:/.test(opts.body)) return new Response(JSON.stringify({ message: 'Query pattern not allowed: ' + JSON.parse(opts.body).q, statusCode: 400 }), { status: 400 });   // v3.82
    const pg = (JSON.parse(opts.body) || {}).page || 1;   // v3.70: a second page, when a test has one
    return new Response(JSON.stringify(pg > 1 ? (serperImg.page2 || { images: [] }) : serperImg.body), { status: serperImg.status, headers: { 'content-type': 'application/json' } });
  }
  if (/gstatic\.com|ytimg\.com|evil\.example/.test(String(url))) {
    if (badThumb && badThumb.test(String(url))) return new Response('', { status: 404 });
    return new Response(thumb.bytes, { status: thumb.status, headers: { 'content-type': thumb.type } });
  }
  if (String(url).indexOf('google.serper.dev') >= 0) {
    if (noSite && /site:/.test(opts.body)) return new Response('{}', { status: 400 });
    return new Response(JSON.stringify(serper.body), { status: serper.status, headers: { 'content-type': 'application/json' } });
  }
  if (modelQueue.length) {
    const q = modelQueue.shift();
    if (q.status !== 200) return new Response(q.body === undefined ? '{}' : q.body, { status: q.status });
    return new Response(JSON.stringify({ choices: [{ message: { content: q.content === undefined ? groq.content : q.content } }] }),
      { status: 200, headers: { 'content-type': 'application/json' } });
  }
  if (groq.status !== 200) return new Response(groqErrBody, { status: groq.status });
  return new Response(JSON.stringify({ choices: [{ message: { content: groq.content } }] }),
    { status: groq.status, headers: { 'content-type': 'application/json' } });
};
const reset = () => { calls = []; modelQueue = []; };

(async () => {
  // ── basics ────────────────────────────────────────────────────────────────
  reset();
  let r = await call({ q: 'goulash' }, 'GET');
  ok('a GET is refused', r.code === 405, r.code);
  r = await call({});
  ok('an empty search is a 400', r.code === 400 && r.body.code === 'missing', JSON.stringify(r.body));
  r = await call({ q: 'x'.repeat(200) });
  ok('an absurdly long search is refused', r.code === 400 && r.body.code === 'too_long', JSON.stringify(r.body));
  ok('…without calling out', calls.length === 0, calls.length);

  // ── with a web-search key ─────────────────────────────────────────────────
  process.env.SEARCH_API_KEY = 'test-search-key';
  reset();
  r = await call({ q: 'beef goulash' });
  ok('a search key means a real web search', r.code === 200 && r.body.source === 'web', JSON.stringify(r.body && r.body.source));
  ok('…with two results carried through', r.body.results.length === 2, JSON.stringify(r.body.results.map(x => x.title)));
  ok('…each with the page to read', r.body.results.every(x => /^https:\/\//.test(x.url)),
    JSON.stringify(r.body.results.map(x => x.url)));
  ok('…and the site named, for the person choosing', r.body.results[0].site === 'recipes.example.com', r.body.results[0].site);
  ok('…with markup stripped out of the blurb', !/[<>]/.test(r.body.results[0].note), r.body.results[0].note);
  const braveCall = calls.find(c => c.url.indexOf('brave') >= 0);
  ok('the key travels in a header, never in the query string',
    braveCall && braveCall.opts.headers['x-subscription-token'] === 'test-search-key'
    && braveCall.url.indexOf('test-search-key') < 0, braveCall && braveCall.url.slice(0, 70));
  ok('…and the search actually asks for a recipe', /recipe/i.test(braveCall.url), braveCall.url.slice(0, 80));

  /* A search engine can return anything, including something pointing back inside this network — and
     the app feeds the URL it gets straight back to /api/recipe to be fetched. Drop it here too. */
  reset();
  brave = { status: 200, body: { web: { results: [
    { title: 'Inside', url: 'http://169.254.169.254/latest/meta-data/', description: '' },
    { title: 'Also inside', url: 'http://192.168.0.10/recipe', description: '' },
    { title: 'Local file', url: 'file:///etc/passwd', description: '' },
    { title: 'Fine', url: 'https://recipes.example.com/ok', description: '' } ] } } };
  r = await call({ q: 'goulash' });
  ok('a result pointing somewhere only the server can reach is dropped',
    r.code === 200 && r.body.results.length === 1 && r.body.results[0].title === 'Fine',
    JSON.stringify(r.body.results.map(x => x.url)));

  reset();
  brave = { status: 200, body: { web: { results: [] } } };
  r = await call({ q: 'nonsense dish' });
  ok('a search with nothing in it says so', r.code === 404 && r.body.code === 'no_results', JSON.stringify(r.body));

  reset();
  brave = { status: 401, body: {} };
  r = await call({ q: 'goulash' });
  ok('a rejected search key is named, not hidden as a generic failure',
    r.code === 502 && r.body.code === 'search_key', JSON.stringify(r.body));

  /* Any other search failure should not kill the feature — the model can still suggest something. */
  reset();
  brave = { status: 500, body: {} };
  r = await call({ q: 'goulash' });
  ok('any other search failure falls through to the model rather than dying',
    r.code === 200 && r.body.source === 'model', JSON.stringify({ c: r.code, s: r.body && r.body.source }));

  // ── without a web-search key ──────────────────────────────────────────────
  delete process.env.SEARCH_API_KEY;
  reset();
  r = await call({ q: 'goulash' });
  ok('with no search key the model is asked instead', r.code === 200 && r.body.source === 'model',
    JSON.stringify(r.body && r.body.source));
  ok('…and it is NOT labelled as coming from the web', r.body.source !== 'web', r.body.source);
  ok('…its suggestions have no page behind them', r.body.results.every(x => x.url === ''),
    JSON.stringify(r.body.results.map(x => x.url)));
  ok('…and nothing was asked of a search engine', !calls.some(c => c.url.indexOf('brave') >= 0),
    JSON.stringify(calls.map(c => c.url.slice(0, 40))));

  const key = process.env.GROQ_API_KEY; delete process.env.GROQ_API_KEY;
  reset();
  r = await call({ q: 'goulash' });
  ok('with neither key it says it is not set up', r.code === 500 && r.body.code === 'not_configured', JSON.stringify(r.body));
  process.env.GROQ_API_KEY = key;

  /* ── which provider (v1.92) ────────────────────────────────────────────────
     The suggestion path is the one that talks to a model, so it is the one that has to reach the
     right provider. Gemini wins when both keys are set; the key that travels must be that
     provider's own, since sending the Groq key to Google would be broken and a leak at once. */
  reset();
  process.env.GEMINI_API_KEY = 'test-gemini-key';
  r = await call({ q: 'goulash' });
  const gcall = calls[calls.length - 1];
  ok('a GEMINI_API_KEY sends the suggestion call to Google, not to Groq',
    r.code === 200 && gcall.url.indexOf('generativelanguage.googleapis.com') >= 0, gcall && gcall.url);
  ok('…carrying the Gemini key and Gemini\'s model, never the Groq ones',
    gcall.opts.headers.authorization === 'Bearer test-gemini-key'
    /* SUPERSEDED by v1.93: the default was gemini-3.8-flash, which allows 20 free requests a day
       and was answering "high demand" to most of them; it is now gemini-3.5-flash-lite, at 500. */
    && JSON.parse(gcall.opts.body).model === 'gemini-3.5-flash-lite',
    JSON.parse(gcall.opts.body).model);
  delete process.env.GEMINI_API_KEY;

  reset();
  r = await call({ q: 'goulash' });
  const qcall = calls[calls.length - 1];
  ok('with only a GROQ_API_KEY the suggestion call still goes to Groq, unchanged',
    r.code === 200 && qcall.url.indexOf('api.groq.com') >= 0
    && qcall.opts.headers.authorization === 'Bearer test-groq-key', qcall && qcall.url);

  delete process.env.GROQ_API_KEY;
  reset();
  r = await call({ q: 'goulash' });
  ok('with NEITHER provider key it is not configured, not a generic search failure',
    r.code === 500 && r.body.code === 'not_configured', JSON.stringify(r.body));
  process.env.GROQ_API_KEY = key;

  // ── the answer is untrusted ───────────────────────────────────────────────
  reset();
  groq = { status: 200, content: JSON.stringify({ results: [
    { title: 'y'.repeat(200), note: 'n'.repeat(400) },
    { title: '', note: 'dropped' },
    { title: 'Fine one', note: 'ok' },
    ...Array.from({ length: 20 }, (_, i) => ({ title: 'extra ' + i, note: '' })) ] }) };
  r = await call({ q: 'goulash' });
  ok('runaway titles and notes are cut to length',
    r.body.results[0].title.length === 90 && r.body.results[0].note.length === 120,
    JSON.stringify({ t: r.body.results[0].title.length, n: r.body.results[0].note.length }));
  ok('a nameless suggestion is dropped', !r.body.results.some(x => !x.title), JSON.stringify(r.body.results.length));
  ok('and the list is capped', r.body.results.length <= 8, r.body.results.length);

  /* v1.91: same retirement that took /api/recipe down took the search with it, and "couldn't search
     just now" pointed nowhere. The suggestion path is the one that talks to the model, so it is the
     one that has to name a model that is gone. */
  reset();
  groq = { status: 400, content: '' };
  groqErrBody = JSON.stringify({ error: { message: 'The model `llama-3.1-8b-instant` has been decommissioned', code: 'model_decommissioned' } });
  r = await call({ q: 'goulash' });
  ok('a retired model is named, not hidden as a generic search failure',
    r.code === 502 && r.body.code === 'model', JSON.stringify(r.body));
  ok('…without the upstream body reaching the client',
    !/llama|decommissioned/i.test(JSON.stringify(r.body)), JSON.stringify(r.body));

  /* v1.92: Google words it differently. Same reasoning as api-recipe.js — a wrong GEMINI_MODEL is
     the likeliest way this breaks for someone setting it up, and it must not read as "no results". */
  reset();
  groq = { status: 400, content: '' };
  groqErrBody = JSON.stringify({ error: { code: 404, status: 'NOT_FOUND',
    message: 'models/gemini-9.9-flash is not found for API version v1beta, or is not supported for generateContent' } });
  r = await call({ q: 'goulash' });
  ok('Google\'s wording for a model that is gone reaches the same message',
    r.code === 502 && r.body.code === 'model', JSON.stringify(r.body));
  groqErrBody = '{}';

  reset();
  groq = { status: 200, content: 'not json at all' };
  r = await call({ q: 'goulash' });
  ok('an unreadable answer is an error, not a crash', r.code === 502 && r.body.code === 'unreadable', JSON.stringify(r.body));

  /* ── v1.93: an overloaded model is waited out, not reported ────────────────
     The same 503 that broke the recipe reader broke the search, and "couldn't search just now"
     blamed the query for a queue. */
  reset();
  groq = { status: 200, content: JSON.stringify({ results: [{ title: 'Classic beef goulash', note: 'Paprika-heavy' }] }) };
  modelQueue = [{ status: 503, body: JSON.stringify({ error: { code: 503, status: 'UNAVAILABLE', message: 'This model is currently experiencing high demand.' } }) }, { status: 200 }];
  r = await call({ q: 'goulash' });
  ok('a 503 is retried, and a success on the second attempt is just a normal answer',
    r.code === 200 && r.body.source === 'model' && r.body.results.length === 1, JSON.stringify({ c: r.code, b: r.body }));
  ok('…having actually called the model twice', calls.length === 2, calls.length);

  reset();
  groq = { status: 503, content: '' };
  groqErrBody = JSON.stringify({ error: { code: 503, status: 'UNAVAILABLE', message: 'This model is currently experiencing high demand. Please try again later.' } });
  r = await call({ q: 'goulash' });
  ok('an overload that outlasts the retries is named "busy", not "upstream" and not "model"',
    r.code === 502 && r.body.code === 'busy', JSON.stringify(r.body));

  reset();
  groq = { status: 429, content: '' }; groqErrBody = '{}';
  r = await call({ q: 'goulash' });
  ok('a 429 is "quota" — a different wait, and different advice', r.code === 502 && r.body.code === 'quota', JSON.stringify(r.body));

  reset();
  groq = { status: 400, content: '' };
  groqErrBody = JSON.stringify({ error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded for this model' } });
  r = await call({ q: 'goulash' });
  ok('…and so is a body naming RESOURCE_EXHAUSTED, whatever the status was',
    r.code === 502 && r.body.code === 'quota', JSON.stringify(r.body));
  ok('…answered once, because a spent quota does not clear in two seconds', calls.length === 1, calls.length);
  groqErrBody = '{}';

  /* ── v1.96: two free backends and a TikTok scope ───────────────────────────
     Brave's free tier asks for a credit card, so Tavily and Serper are first-class. Each is a
     SEPARATE mapping path, which is exactly where a host guard gets forgotten — so every provider
     is checked for it, not just the one that had it first. */
  process.env.TAVILY_API_KEY = 'test-tavily-key';
  brave = { status: 200, body: { web: { results: [{ title: 'Brave Goulash', url: 'https://recipes.example.com/brave', description: 'b' }] } } };
  reset();
  r = await call({ q: 'goulash' });
  let tcall = calls.find(c => c.url.indexOf('tavily') >= 0);
  ok('a TAVILY_API_KEY searches Tavily, and says so',
    r.code === 200 && r.body.source === 'web' && r.body.provider === 'tavily', JSON.stringify({ c: r.code, p: r.body && r.body.provider }));
  ok('…mapping results[]/content into the app\'s shape',
    r.body.results.length === 1 && r.body.results[0].url === 'https://recipes.example.com/tav'
    && r.body.results[0].note === 'A stew, from Tavily', JSON.stringify(r.body.results));
  ok('…with the key in the authorization header and never in the URL',
    tcall && tcall.opts.headers.authorization === 'Bearer test-tavily-key'
    && tcall.url.indexOf('test-tavily-key') < 0, tcall && tcall.url);
  ok('…and nothing asked of the other two backends',
    !calls.some(c => /brave|serper/.test(c.url)), JSON.stringify(calls.map(c => c.url.slice(0, 40))));

  reset();
  tavily = { status: 200, body: { results: [
    { title: 'Inside', url: 'http://169.254.169.254/latest/meta-data/', content: '' },
    { title: 'Fine', url: 'https://recipes.example.com/ok', content: '' } ] } };
  r = await call({ q: 'goulash' });
  ok('Tavily\'s own mapping drops a result only the server could reach',
    r.code === 200 && r.body.results.length === 1 && r.body.results[0].title === 'Fine',
    JSON.stringify(r.body.results.map(x => x.url)));

  reset();
  r = await call({ q: 'goulash', scope: 'tiktok' });
  tcall = calls.find(c => c.url.indexOf('tavily') >= 0);
  ok('the TikTok scope reaches Tavily as include_domains, which is what Tavily understands',
    JSON.stringify(JSON.parse(tcall.opts.body).include_domains) === '["tiktok.com"]', tcall.opts.body);

  reset();
  r = await call({ q: 'goulash', scope: { evil: 1 } });
  tcall = calls.find(c => c.url.indexOf('tavily') >= 0);
  ok('a scope that is not a scope falls back to the web, never reaching the query',
    JSON.parse(tcall.opts.body).include_domains === undefined
    && !/evil|object/i.test(JSON.parse(tcall.opts.body).query), tcall.opts.body);
  reset();
  await call({ q: 'goulash', scope: '../../etc' });
  ok('…and so does a path-shaped one', !/etc/.test(JSON.parse(calls.find(c => c.url.indexOf('tavily') >= 0).opts.body).query), '');
  reset();
  await call({ q: 'goulash', scope: 999 });
  ok('…and a number', !/999/.test(JSON.parse(calls.find(c => c.url.indexOf('tavily') >= 0).opts.body).query), '');
  tavily = { status: 200, body: { results: [{ title: 'Tavily Goulash', url: 'https://recipes.example.com/tav', content: 'A stew, from Tavily' }] } };

  // ── Serper ────────────────────────────────────────────────────────────────
  delete process.env.TAVILY_API_KEY;
  process.env.SERPER_API_KEY = 'test-serper-key';
  reset();
  r = await call({ q: 'goulash' });
  let scall = calls.find(c => c.url.indexOf('serper') >= 0);
  ok('a SERPER_API_KEY searches Serper, and says so',
    r.code === 200 && r.body.source === 'web' && r.body.provider === 'serper', JSON.stringify({ c: r.code, p: r.body && r.body.provider }));
  ok('…mapping organic[]/link/snippet into the app\'s shape',
    r.body.results.length === 1 && r.body.results[0].url === 'https://recipes.example.com/ser'
    && r.body.results[0].note === 'A stew, from Serper', JSON.stringify(r.body.results));
  ok('…with the key in x-api-key and never in the URL',
    scall && scall.opts.headers['x-api-key'] === 'test-serper-key' && scall.url.indexOf('test-serper-key') < 0, scall && scall.url);

  reset();
  serper = { status: 200, body: { organic: [
    { title: 'Inside', link: 'http://192.168.0.10/recipe', snippet: '' },
    { title: 'Fine', link: 'https://recipes.example.com/ok', snippet: '' } ] } };
  r = await call({ q: 'goulash' });
  ok('Serper\'s own mapping drops a result only the server could reach',
    r.code === 200 && r.body.results.length === 1 && r.body.results[0].title === 'Fine',
    JSON.stringify(r.body.results.map(x => x.url)));
  serper = { status: 200, body: { organic: [{ title: 'Serper Goulash', link: 'https://recipes.example.com/ser', snippet: 'A stew, from Serper' }] } };

  reset();
  await call({ q: 'goulash', scope: 'tiktok' });
  scall = calls.find(c => c.url.indexOf('serper') >= 0);
  ok('Serper takes the TikTok scope as site: in the query text, because that is all it accepts',
    /site:tiktok\.com/.test(JSON.parse(scall.opts.body).q), scall.opts.body);

  // ── Brave, and precedence ─────────────────────────────────────────────────
  delete process.env.SERPER_API_KEY;
  process.env.SEARCH_API_KEY = 'test-search-key';
  reset();
  const braveWas = brave; brave = { status: 200, body: { web: { results: [{ title: 'A video', url: 'https://www.tiktok.com/@cook/video/9', description: '' }, { title: 'Not one', url: 'https://www.google.com/search?q=goulash', description: '' }] } } };
  r = await call({ q: 'goulash', scope: 'tiktok' });
  ok('…and drops what is not TikTok, since site: is only a request (v3.70)', r.body.results.length === 1 && /tiktok\.com/.test(r.body.results[0].url), JSON.stringify(r.body.results));
  brave = braveWas;
  const bcall = calls.find(c => c.url.indexOf('brave') >= 0);
  ok('Brave takes it as site: too, and still names itself',
    r.body.provider === 'brave' && /site%3Atiktok.com/i.test(bcall.url), bcall && bcall.url.slice(0, 120));
  reset();
  r = await call({ q: 'goulash' });
  ok('a Brave-only setup still drops an inward-pointing result',
    r.code === 200 && r.body.results.every(x => /^https:\/\/recipes\.example\.com/.test(x.url)), JSON.stringify(r.body.results.map(x => x.url)));

  process.env.SERPER_API_KEY = 'test-serper-key';
  reset();
  r = await call({ q: 'goulash' });
  ok('with Serper and Brave both set, Serper wins and Brave is not called',
    r.body.provider === 'serper' && !calls.some(c => c.url.indexOf('brave') >= 0), JSON.stringify(calls.map(c => c.url.slice(0, 40))));

  process.env.TAVILY_API_KEY = 'test-tavily-key';
  reset();
  r = await call({ q: 'goulash' });
  ok('with all three set, Tavily wins and it is the ONLY backend called',
    r.body.provider === 'tavily' && calls.length === 1 && calls[0].url.indexOf('tavily') >= 0,
    JSON.stringify(calls.map(c => c.url.slice(0, 40))));
  delete process.env.TAVILY_API_KEY; delete process.env.SERPER_API_KEY; delete process.env.SEARCH_API_KEY;

  /* SUPERSEDED by v1.98: v1.96 refused the TikTok scope outright with no search key, because a dish
     name the model invented is not a video. The concern was right; the remedy was not. The app now
     puts a TikTok link on every result — a link, which needs no key — so an idea is offered as an
     idea with a real route to actual videos, rather than being withheld. So the scope falls through
     to model suggestions, and no_video_search survives for the one case where there is genuinely
     nothing to show: no search key AND no model. Both are real, so both are checked. */
  reset();
  /* earlier sections leave the model stub in a failure state; the model has to answer here. */
  groq = { status: 200, content: JSON.stringify({ results: [
    { title: 'Classic beef goulash', note: 'Paprika-heavy, slow cooked' } ] }) };
  r = await call({ q: 'goulash', scope: 'tiktok' });
  ok('TikTok search with no search key falls through to model suggestions',
    r.code === 200 && r.body.source === 'model' && r.body.provider === '' && r.body.results.length > 0,
    JSON.stringify(r.body));
  ok('…still labelled as ideas, with no page invented behind them',
    r.body.results.every(x => x.url === ''), JSON.stringify(r.body.results.map(x => x.url)));

  const k2 = process.env.GROQ_API_KEY; delete process.env.GROQ_API_KEY;
  reset();
  r = await call({ q: 'goulash', scope: 'tiktok' });
  ok('…but with no model either, there is nothing to show and it says so',
    r.code === 404 && r.body.code === 'no_video_search', JSON.stringify(r.body));
  ok('…without asking anything of anyone', calls.length === 0, JSON.stringify(calls.map(c => c.url.slice(0, 40))));
  process.env.GROQ_API_KEY = k2;

  /* ── v3.68: results as photo cards. With Serper and pics:true one image search gives each page AND its photo. ── */
  process.env.SERPER_API_KEY = 'test-serper-key';
  const im = (title, link, n) => ({ title, link, thumbnailUrl: 'https://encrypted-tbn' + n + '.gstatic.com/images?q=tbn:' + n });
  const five = [im('Goulash one', 'https://a.example.com/1', 0), im('Pinned goulash', 'https://www.pinterest.com.au/pin/1', 1), im('Stock goulash', 'https://www.shutterstock.com/x', 1),
    im('Goulash two', 'https://b.example.com/2', 1), im('Goulash two again', 'https://b.example.com/2?utm=1', 2), im('Inside', 'http://192.168.0.10/r', 2),
    { title: 'Goulash three', link: 'https://c.example.com/3', thumbnailUrl: 'https://evil.example/t.jpg' }, im('Goulash four', 'https://d.example.com/4', 3)];
  reset(); serperImg = { status: 200, body: { images: five } };
  r = await call({ q: 'beef goulash', pics: true });
  /* SUPERSEDED by v3.70: these four pages give three photos, so a second page and the plain search follow; one call is proved below, with enough photos */
  ok('pics: the image search answers, labelled as the web', r.code === 200 && r.body.source === 'web' && r.body.provider === 'serper'
    && /\/images$/.test(calls[0].url), JSON.stringify(calls.map(c => c.url.slice(0, 44))));
  ok('…asking for a recipe, with the key in a header only', /recipe/i.test(calls[0].opts.body) && calls[0].opts.headers['x-api-key'] === 'test-serper-key' && !/test-serper-key/.test(calls[0].url + calls[0].opts.body), calls[0].opts.body);
  ok('…picture-only sites, repeats and addresses inside the network are left out', r.body.results.map(x => x.url).join() === 'https://a.example.com/1,https://b.example.com/2,https://d.example.com/4,https://c.example.com/3,https://recipes.example.com/ser', JSON.stringify(r.body.results.map(x => x.url)));
  ok('…each photo arrives as a small data: URL, and no thumbnail address is passed on', /^data:image\/jpeg;base64,/.test(r.body.results[0].pic) && r.body.results.every(x => !('thumb' in x)), JSON.stringify(r.body.results[0]));
  ok('…a photo that is not on Google\'s own picture host is never fetched', !r.body.results[3].pic && !calls.some(c => /evil\.example/.test(c.url)), JSON.stringify(r.body.results[3]));

  thumb = { status: 200, type: 'image/svg+xml', bytes: Buffer.from('<svg/>') }; reset();
  r = await call({ q: 'beef goulash', pics: true });
  ok('…something that is not a photo is dropped, and the result stays', r.body.results.length === 5 && r.body.results.every(x => !x.pic), JSON.stringify(r.body.results.map(x => !!x.pic)));
  thumb = { status: 200, type: 'image/jpeg', bytes: Buffer.alloc(130000, 1) }; reset();
  r = await call({ q: 'beef goulash', pics: true });
  ok('…so is one that is too big', r.body.results.every(x => !x.pic), '');
  thumb = { status: 200, type: 'image/jpeg', bytes: Buffer.from([0xff, 0xd8, 0xff, 1, 2, 3]) };

  /* ── v3.70: O saw "some photos, some is no photos". Every page found is tried, and only those with their photo are shown. ── */
  const many = Array.from({ length: 16 }, (_, i) => ({ title: 'Goulash ' + i, link: 'https://s' + i + '.example.com/r', thumbnailUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:n' + i + 'z' }));
  reset(); serperImg = { status: 200, body: { images: many } }; badThumb = /tbn:n(1|3|4|6)z/;
  r = await call({ q: 'beef goulash', pics: true });
  ok('a photo that fails is replaced by the next page that has one: eight results, eight photos', r.body.results.length === 8 && r.body.results.every(x => x.pic)
    && r.body.results.map(x => x.title.slice(8)).join() === '0,2,5,7,8,9,10,11', JSON.stringify(r.body.results.map(x => [x.title, !!x.pic])));
  ok('…for one search, and it asks for enough pages to choose from', calls.filter(c => c.url.indexOf('serper.dev') >= 0).length === 1 && JSON.parse(calls[0].opts.body).num === 20 && !('page' in JSON.parse(calls[0].opts.body)), calls[0].opts.body);
  reset(); badThumb = /tbn:n(1?[0-9])z/; serperImg = { status: 200, body: { images: many.slice(0, 5) }, page2: { images: [0, 1, 2, 3, 4].map(i => im('More ' + i, 'https://m' + i + '.example.com/r', 1)) } };
  r = await call({ q: 'beef goulash', pics: true });
  ok('…too few, and the second page of the photo search fills in, still only pages with photos', r.body.results.length === 5 && r.body.results.every(x => x.pic && /^More/.test(x.title))
    && calls.filter(c => /serper\.dev/.test(c.url)).map(c => c.url.split('/').pop()).join() === 'images,images', JSON.stringify(r.body.results.map(x => [x.title, !!x.pic])));
  badThumb = null;

  reset(); serperImg = { status: 200, body: { images: five.slice(0, 1) } };
  r = await call({ q: 'beef goulash', pics: true });
  ok('…with too few photos, the plain results follow them', r.body.results.map(x => x.url).join() === 'https://a.example.com/1,https://recipes.example.com/ser', JSON.stringify(r.body.results.map(x => x.url)));

  reset(); serperImg = { status: 200, body: { images: [im('A video', 'https://www.tiktok.com/@cook/video/1', 0), im('A page', 'https://a.example.com/1', 1), im('Look-alike', 'https://tiktok.com.evil.example/1', 1)] } };
  r = await call({ q: 'beef goulash', scope: 'tiktok', pics: true });
  ok('…TikTok keeps only TikTok\'s own pages from the photo search', r.body.results.filter(x => x.pic).map(x => x.url).join() === 'https://www.tiktok.com/@cook/video/1', JSON.stringify(r.body.results.map(x => x.url)));

  /* ── v3.70: O picked TikTok and got three TikToks and then google.com. A filter shows that site alone, whichever search the result came from. ── */
  const serperWas = serper;
  serper = { status: 200, body: { organic: [{ title: 'Google page', link: 'https://www.google.com/search?q=quiche', snippet: '' }, { title: 'Plain TikTok', link: 'https://www.tiktok.com/@b/video/22', snippet: '' }, { title: 'A tag page', link: 'https://www.tiktok.com/tag/quiche', snippet: '' }] } };
  reset(); serperImg = { status: 200, body: { images: [im('T1', 'https://www.tiktok.com/@a/video/11', 0), im('T2', 'https://www.tiktok.com/@a/photo/12', 1), im('T3', 'https://vm.tiktok.com/ZSabc123/', 1), im('Discover', 'https://www.tiktok.com/discover/quiche', 1)] } };
  r = await call({ q: 'mushroom quiche', scope: 'tiktok', pics: true });
  ok('the TikTok filter gives TikTok videos and nothing else, the ones with photos first', r.body.results.map(x => x.title + (x.pic ? '+' : '')).join() === 'T1+,T2+,T3+,Plain TikTok', JSON.stringify(r.body.results.map(x => [x.title, x.url, !!x.pic])));
  const SITE = {
    youtube: [['https://www.youtube.com/watch?v=abcdefghijk', 'https://www.youtube.com/shorts/abcdefghij2', 'https://youtu.be/abcdefghij3', 'https://m.youtube.com/watch?v=abcdefghij4'], ['https://www.youtube.com/@cook', 'https://www.youtube.com/results?search_query=q', 'https://youtube.com.evil.example/watch?v=abcdefghijk']],
    instagram: [['https://www.instagram.com/p/Abc_1/', 'https://www.instagram.com/reel/Abc_2/', 'https://www.instagram.com/cook/reel/Abc_3/', 'https://instagram.com/tv/Abc_4/'], ['https://www.instagram.com/cook/', 'https://www.instagram.com/explore/tags/quiche/', 'https://notinstagram.com/p/1/']],
    facebook: [['https://www.facebook.com/cook/posts/1', 'https://www.facebook.com/cook/videos/2', 'https://m.facebook.com/reel/3', 'https://www.facebook.com/photo.php?fbid=4'], ['https://www.facebook.com/cook', 'https://l.google.com/facebook.com/posts/1']] };
  for (const k of Object.keys(SITE)) {
    reset(); serperImg = { status: 200, body: { images: SITE[k][1].concat(SITE[k][0]).map((u, i) => im('r' + i, u, 1)) } };
    r = await call({ q: 'quiche', scope: k, pics: true });
    ok('the ' + k + ' filter asks for that site and keeps only its posts, each with a photo', new RegExp('site:' + k + '\\.com').test(JSON.parse(calls[0].opts.body).q) && r.body.results.map(x => x.url).join() === SITE[k][0].map(u => new URL(u).toString()).join() && r.body.results.every(x => x.pic), JSON.stringify(r.body.results.map(x => x.url)));
  }
  reset(); badThumb = /tbn:/; serperImg = { status: 200, body: { images: [im('Y', 'https://www.youtube.com/watch?v=abcdefghijk', 1)] } };
  serper = { status: 200, body: { organic: [{ title: 'Y2', link: 'https://www.youtube.com/watch?v=abcdefghij2', snippet: '' }] } };
  r = await call({ q: 'quiche', scope: 'youtube', pics: true });
  ok('a YouTube video the search has no photo for shows its own picture', r.body.results.length === 2 && r.body.results.every(x => x.pic) && calls.some(c => c.url === 'https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg'), JSON.stringify(r.body.results.map(x => [x.url, !!x.pic])));
  badThumb = null;
  reset(); serperImg = { status: 200, body: { images: [im('G', 'https://www.google.com/search?q=quiche', 1), im('W', 'https://w.example.com/r', 1)] } }; serper = { status: 200, body: { organic: [{ title: 'G2', link: 'https://www.google.com/maps', snippet: '' }, { title: 'W2', link: 'https://w2.example.com/r', snippet: '' }] } };
  r = await call({ q: 'quiche', pics: true });
  ok('Google\'s own pages are never offered as recipes', r.body.results.map(x => x.title).join() === 'W,W2', JSON.stringify(r.body.results.map(x => x.url)));
  reset(); serperImg = { status: 500, body: {} }; serper = { status: 500, body: {} };
  r = await call({ q: 'quiche', scope: 'instagram', pics: true });
  ok('a site search that fails says so, rather than showing made-up dish ideas under that site', r.code === 502 && r.body.code === 'upstream', JSON.stringify(r.body));
  serper = serperWas;

  reset(); serperImg = { status: 500, body: {} };
  r = await call({ q: 'beef goulash', pics: true });
  ok('…a photo search that fails gives the plain search instead', r.code === 200 && r.body.source === 'web' && r.body.results[0].url === 'https://recipes.example.com/ser', JSON.stringify(r.body.results));
  reset(); serperImg = { status: 403, body: {} };
  r = await call({ q: 'beef goulash', pics: true });
  ok('…and a refused key is still named', r.code === 502 && r.body.code === 'search_key', JSON.stringify(r.body));
  reset(); serperImg = { status: 200, body: { images: five } };
  r = await call({ q: 'beef goulash' });
  ok('without pics nothing changes: the plain search, no photos', /\/search$/.test(calls[0].url) && calls.length === 1 && !r.body.results.some(x => x.pic), JSON.stringify(calls.map(c => c.url)));
  delete process.env.SERPER_API_KEY;
  reset();
  r = await call({ q: 'beef goulash', pics: true });
  ok('with no search key pics changes nothing: ideas, labelled as ideas', r.code === 200 && r.body.source === 'model' && r.body.results.every(x => !x.url && !x.pic), JSON.stringify(r.body.source));

  /* ── v3.82: O: "only google search provide pictures". A photo search held to one site by site: was refused, silently, and plain results took its
     place. It is asked again with the site's name as a word, and only that site's posts are kept. ── */
  process.env.SERPER_API_KEY = 'test-serper-key'; noSite = true;
  const errs = [], err0 = console.error; console.error = (m) => errs.push(String(m));
  const mixed = [im('T1', 'https://www.tiktok.com/@a/video/11', 0), im('Blog', 'https://blog.example.com/tiktok-quiche', 1), im('T2', 'https://www.tiktok.com/@a/video/12', 1), im('T3', 'https://www.tiktok.com/@a/video/13', 1), im('T4', 'https://www.tiktok.com/@a/video/14', 1)];
  reset(); serperImg = { status: 200, body: { images: mixed } };
  r = await call({ q: 'mushroom quiche', scope: 'tiktok', pics: true });
  const asked = () => calls.filter(c => /serper\.dev/.test(c.url)).map(c => c.url.split('/').pop() + ' ' + JSON.parse(c.opts.body).q);
  ok('v3.82: a photo search refused for one site is asked again with the site\'s name, and gives that site\'s posts with photos', r.body.results.map(x => x.title + (x.pic ? '+' : '')).join() === 'T1+,T2+,T3+,T4+'
    && asked().join('|') === 'images mushroom quiche recipe site:tiktok.com|images mushroom quiche recipe tiktok', JSON.stringify([r.body, asked()]).slice(0, 400));
  ok('…the refusal is logged with its reason and without the words searched for', errs.some(e => /photo search refused: 400 Query pattern not allowed/.test(e)) && !errs.some(e => /quiche/.test(e)), JSON.stringify(errs));
  reset(); r = await call({ q: 'mushroom quiche', scope: 'tiktok', pics: true });
  ok('…and the next search does not ask the refused way again', r.body.results.length === 4 && asked().join('|') === 'images mushroom quiche recipe tiktok', JSON.stringify(asked()));
  reset(); serper = { status: 200, body: { organic: [{ title: 'P1', link: 'https://www.tiktok.com/@a/video/21', snippet: '' }, { title: 'Blog', link: 'https://blog.example.com/t', snippet: '' }] } };
  r = await call({ q: 'mushroom quiche', scope: 'tiktok' });
  ok('…the plain search does the same', r.body.results.map(x => x.title).join() === 'P1' && asked().join('|') === 'search mushroom quiche recipe site:tiktok.com|search mushroom quiche recipe tiktok', JSON.stringify([r.body, asked()]));
  /* what is left on the plan, for Diagnostics (O: "add search number done vs remaining") */
  reset(); r = await call({ left: true }); const ac = calls[0];
  ok('what is left is read from the search service, with the key in a header and nowhere else', r.code === 200 && r.body.left === 2180 && r.body.free === 2500 && calls.length === 1 && ac.opts.headers['x-api-key'] === 'test-serper-key' && !/test-serper-key/.test(ac.url + JSON.stringify(r.body)), JSON.stringify([r.body, ac && ac.url]));
  const none = []; for (const a of [{ status: 404, body: 'no' }, { status: 200, body: '{}' }, { status: 200, body: 'x' }, { status: 200, body: '{"balance":"2180"}' }, { net: true }]) { account = a; reset(); r = await call({ left: true }); none.push(r.code + ':' + r.body.left); }
  ok('…and when it doesn\'t say, the answer is that it isn\'t known, never a guess', none.every(x => x === '200:null'), none.join());
  serper = serperWas; console.error = err0; noSite = false; delete process.env.SERPER_API_KEY;
  reset(); r = await call({ left: true }); ok('…nor with no search key, and nobody is asked', r.body.left === null && calls.length === 0, JSON.stringify(r.body));

  let pass = 0; results.forEach(([n, c, x]) => { if (c) pass++; console.log((c ? 'PASS' : 'FAIL') + '  ' + n + (x ? '   ' + x : '')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass === results.length ? 0 : 1);
})();
