/* api/recipe.js — a Node test, not a browser one. Run it with `node .claude/tests/api-recipe.js`;
   it needs no server and no network, because the one call the endpoint makes outward is stubbed.

   WHY THIS EXISTS AT ALL: v1.86 made this endpoint fetch a URL that a user typed. That is a request
   only the server can make, from inside the deployment's own network, so the guards around it are the
   most security-relevant code in the repo and the least visible in a screenshot. The browser suites
   cannot reach any of it.

   WHAT THESE CHECKS HAVE TO PROVE:
   - a link to somewhere only the server can reach is refused — loopback, private ranges, link-local
     (the cloud metadata address), and non-http schemes;
   - a PUBLIC host that redirects inward is refused too, which is the guard people forget;
   - a page is read as a page: capped, content-type checked, and schema.org Recipe JSON-LD preferred
     over the surrounding prose;
   - a photo goes to the vision model in the multimodal shape, and a missing vision model is reported
     as its own thing rather than as a generic failure — Groq's image-capable line-up changes;
   - the model's answer is untrusted: categories, quantities and lengths are all coerced;
   - a dish NAME (v1.89, for a search suggestion with no page behind it) is written out by the text
     model under its own prompt — the app must not be sent a recipe for the wrong thing;
   - v3.61: a link's cover picture (JSON-LD image, og:image, a TikTok's thumbnail_url) comes back as a data: URL,
     fetched under the SAME guards as the page (no private hosts, redirects re-checked, image types only, never
     svg, a size cap), and any failure there leaves the import itself untouched; a no_caption error carries the
     caption and picture; and a fetch_failed log line says which kind and on which host, never the path. */
process.env.GROQ_API_KEY = 'test-key';
process.env.GROQ_VISION_MODEL = 'test-vision-model';
process.env.GROQ_MODEL = 'test-text-model';   // v1.91: the text model is a setting too, so the suite sets it
const handler = require('../../api/recipe.js');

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

/* The one outward call is stubbed. `calls` records what the endpoint actually sent, so the checks can
   assert the request shape rather than only the reply. */
let calls = [];
let groqReply = { title: 'Stew', servings: 4, items: [{ name: 'onion', qty: 2, weight: '', category: 'vegetable' }] };
let groqStatus = 200;
let groqErrBody = '{}';   /* v1.91: what a failing upstream SAYS decides which error the app shows */
let pages = {};
/* v1.95: a TikTok link is read through TikTok's public oEmbed endpoint, so the stub answers that
   host too. `tiktokOembed` is what the endpoint gets back (null = the endpoint itself failing). */
let tiktokOembed = { title: '' };
/* v1.93: the endpoint may now call the model MORE THAN ONCE — an overloaded model is retried. A
   single fixed reply cannot express "503, then 200", which is the whole behaviour of this version,
   so the stub can be handed a queue of replies it shifts through. Empty queue = the old behaviour. */
let modelQueue = [];
const realFetch = globalThis.fetch;
const modelBody = (reply) => JSON.stringify({ choices: [{ message: {
  content: typeof reply === 'string' ? reply : JSON.stringify(reply) } }] });
globalThis.fetch = async (url, opts) => {
  calls.push({ url: String(url), opts });
  /* v1.92: the stub answers for EITHER provider's chat-completions endpoint. Routing only on
     api.groq.com would drop a Gemini call into the page-fetch branch below and every provider
     check would fail for the wrong reason. */
  if (String(url).indexOf('api.groq.com') >= 0 || String(url).indexOf('generativelanguage.googleapis.com') >= 0) {
    if (modelQueue.length) {
      const q = modelQueue.shift();
      if (q.status !== 200) return new Response(q.body === undefined ? '{}' : q.body, { status: q.status });
      return new Response(modelBody(q.reply === undefined ? groqReply : q.reply),
        { status: 200, headers: { 'content-type': 'application/json' } });
    }
    if (groqStatus !== 200) return new Response(groqErrBody, { status: groqStatus });
    const content = typeof groqReply === 'string' ? groqReply : JSON.stringify(groqReply);
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }),
      { status: 200, headers: { 'content-type': 'application/json' } });
  }
  if (String(url).indexOf('tiktok.com/oembed') >= 0) {
    if (!tiktokOembed) return new Response('nope', { status: 404 });
    return new Response(JSON.stringify(tiktokOembed), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  const p = pages[String(url)];
  if (!p) return new Response('not found', { status: 404 });
  if (p.redirect) return new Response(null, { status: 302, headers: { location: p.redirect } });
  return new Response(p.body, { status: p.status || 200, headers: { 'content-type': p.type || 'text/html' } });
};
const reset = () => { calls = []; modelQueue = []; groqStatus = 200; groqErrBody = '{}'; pages = {}; tiktokOembed = { title: '' }; groqReply = { title: 'Stew', servings: 4, items: [{ name: 'onion', qty: 2, weight: '', category: 'vegetable' }] }; };

const IMG = 'data:image/jpeg;base64,' + 'A'.repeat(200);

(async () => {
  // ── the basics ────────────────────────────────────────────────────────────
  reset();
  let r = await call({ text: 'x' }, 'GET');
  ok('a GET is refused', r.code === 405, r.code);

  r = await call({});
  ok('a body with none of text/url/image is a 400', r.code === 400 && r.body.code === 'missing', JSON.stringify(r.body));

  const key = process.env.GROQ_API_KEY; delete process.env.GROQ_API_KEY;
  r = await call({ text: 'onions' });
  ok('no API key is reported as not configured, not as a parse failure',
    r.code === 500 && r.body.code === 'not_configured', JSON.stringify(r.body));
  process.env.GROQ_API_KEY = key;

  /* ── which provider (v1.92) ────────────────────────────────────────────────
     Two keys, one code path. Gemini wins when both are set, because a key someone went and made
     is the one they meant to use. What must hold: the call goes to the right host, carries the
     RIGHT key (sending the Groq key to Google would be both broken and a leak), and uses that
     provider's model. And the Groq path must be exactly as it was — everything below this
     section is the Groq path, and it is the regression guard. */
  reset();
  process.env.GEMINI_API_KEY = 'test-gemini-key';
  r = await call({ text: 'onions' });
  ok('a GEMINI_API_KEY sends the call to Google, not to Groq',
    r.code === 200 && calls[0].url.indexOf('generativelanguage.googleapis.com') >= 0, calls[0] && calls[0].url);
  ok('…carrying the Gemini key, never the Groq one',
    calls[0].opts.headers.authorization === 'Bearer test-gemini-key'
    && calls[0].opts.headers.authorization.indexOf(process.env.GROQ_API_KEY) < 0,
    calls[0].opts.headers.authorization);
  /* SUPERSEDED by v1.93: this named gemini-3.8-flash, which was answering "high demand" to most
     calls and allows 20 requests a day on the free tier. The default is now gemini-3.5-flash-lite —
     500 a day, and multimodal, so the photo path still works. The thing that has to hold is
     unchanged: Gemini's own default, never GROQ_MODEL. */
  ok('…and Gemini\'s own default model, not GROQ_MODEL',
    JSON.parse(calls[0].opts.body).model === 'gemini-3.5-flash-lite', JSON.parse(calls[0].opts.body).model);

  reset();
  process.env.GEMINI_MODEL = 'test-gemini-model';
  r = await call({ text: 'onions' });
  ok('GEMINI_MODEL overrides that default, so the next retirement is a setting',
    JSON.parse(calls[0].opts.body).model === 'test-gemini-model', JSON.parse(calls[0].opts.body).model);

  reset();
  r = await call({ image: IMG });
  ok('on Gemini a PHOTO uses the same model as text — there is no second model to configure',
    r.code === 200 && JSON.parse(calls[0].opts.body).model === 'test-gemini-model',
    JSON.parse(calls[0].opts.body).model);

  reset(); groqStatus = 400;
  r = await call({ image: IMG });
  ok('…so a Gemini photo failure never blames GROQ_VISION_MODEL, a setting that does not exist there',
    r.code === 502 && r.body.code !== 'vision_model' && (r.body.code === 'model' || r.body.code === 'upstream'),
    JSON.stringify(r.body));
  delete process.env.GEMINI_MODEL;
  delete process.env.GEMINI_API_KEY;

  reset();
  r = await call({ text: 'onions' });
  ok('with only a GROQ_API_KEY the call still goes to Groq, unchanged',
    r.code === 200 && calls[0].url.indexOf('api.groq.com') >= 0
    && calls[0].opts.headers.authorization === 'Bearer test-key'
    && JSON.parse(calls[0].opts.body).model === 'test-text-model', calls[0] && calls[0].url);

  delete process.env.GROQ_API_KEY;
  reset();
  r = await call({ text: 'onions' });
  ok('with NEITHER key it is still not configured, not a parse failure',
    r.code === 500 && r.body.code === 'not_configured', JSON.stringify(r.body));
  process.env.GROQ_API_KEY = key;

  // ── pasted text ───────────────────────────────────────────────────────────
  reset();
  r = await call({ text: 'Beef stew\n2 onions\n500g beef' });
  ok('pasted text is parsed', r.code === 200 && r.body.items.length === 1, JSON.stringify(r.body));
  /* SUPERSEDED by v1.91: this named llama-3.1-8b-instant, which Groq shut down on 2026-08-16 — so the
     check that was meant to prove "the text model, not the vision one" instead pinned the app to a dead
     model and would have broken again on the next retirement. It asks the endpoint what it is configured
     to use, which is the thing that actually has to hold: the text model, never the vision one, and JSON
     asked for explicitly. GROQ_MODEL is set at the top of this file, so the literal below is the test's
     own value, not a model name compiled into the app. */
  ok('…by the text model, with a JSON response format asked for', (() => {
    const b = JSON.parse(calls[0].opts.body);
    return b.model === 'test-text-model' && b.model !== process.env.GROQ_VISION_MODEL
      && b.response_format && b.response_format.type === 'json_object';
  })(), calls[0] && JSON.parse(calls[0].opts.body).model);

  reset();
  r = await call({ text: 'x'.repeat(9000) });
  ok('an over-long paste is refused before it costs anything', r.code === 400 && r.body.code === 'too_long', JSON.stringify(r.body));
  ok('…without calling out', calls.length === 0, calls.length);

  // ── the link guard ────────────────────────────────────────────────────────
  for (const [what, u] of [
    ['loopback by name', 'http://localhost/r'],
    ['loopback by address', 'http://127.0.0.1/r'],
    ['the cloud metadata address', 'http://169.254.169.254/latest/meta-data/'],
    ['a private 10.x host', 'http://10.1.2.3/r'],
    ['a private 192.168.x host', 'http://192.168.0.1/r'],
    ['a private 172.16-31.x host', 'http://172.20.0.5/r'],
    ['an .internal host', 'http://vault.internal/r'],
    ['a .local host', 'http://printer.local/r'],
    ['a file:// URL', 'file:///etc/passwd'],
    ['a non-URL', 'not a url at all'],
  ]) {
    reset();
    r = await call({ url: u });
    ok(`a link to ${what} is refused`, r.code === 400 && (r.body.code === 'bad_url' || r.body.code === 'blocked_url'),
      JSON.stringify({ code: r.code, body: r.body }));
    ok(`…and nothing was fetched for ${what}`, calls.length === 0, calls.length);
  }

  // ── a public host that redirects inward ───────────────────────────────────
  reset();
  pages['https://recipes.example.com/x'] = { redirect: 'http://169.254.169.254/latest/meta-data/' };
  r = await call({ url: 'https://recipes.example.com/x' });
  ok('a PUBLIC link that redirects to a private address is refused at the hop',
    r.code === 400 && r.body.code === 'blocked_url', JSON.stringify(r.body));
  ok('…and the private address was never requested',
    !calls.some(c => c.url.indexOf('169.254') >= 0), JSON.stringify(calls.map(c => c.url)));

  // ── a real page ───────────────────────────────────────────────────────────
  reset();
  pages['https://recipes.example.com/goulash'] = { body: `<html><head>
    <script type="application/ld+json">{"@type":"Recipe","name":"Beef Goulash","recipeYield":"6 servings",
      "recipeIngredient":["2 pounds ground beef","2 yellow onions","3 cups tomato sauce"]}<\/script>
    </head><body><p>Lots of unrelated prose about the author's childhood.</p></body></html>` };
  r = await call({ url: 'https://recipes.example.com/goulash' });
  ok('a public recipe link is fetched and parsed', r.code === 200, JSON.stringify({ c: r.code, b: r.body }));
  const sent = JSON.parse(calls[calls.length - 1].opts.body).messages[1].content;
  ok('…using the page\'s Recipe JSON-LD rather than its prose',
    /Beef Goulash/.test(sent) && /ground beef/.test(sent) && !/childhood/.test(sent), sent.slice(0, 120));

  reset();
  pages['https://recipes.example.com/plain'] = { body: '<html><body><h1>Soup</h1><p>1 onion</p><p>2 carrots</p><p>Simmer for twenty minutes and season to taste, then serve hot.</p></body></html>' };
  r = await call({ url: 'https://recipes.example.com/plain' });
  ok('a page with no JSON-LD falls back to its text', r.code === 200, JSON.stringify(r.body));
  const sent2 = JSON.parse(calls[calls.length - 1].opts.body).messages[1].content;
  ok('…with the tags stripped', !/</.test(sent2) && /onion/.test(sent2), sent2.slice(0, 80));

  reset();
  pages['https://cdn.example.com/pic.png'] = { body: 'binary', type: 'image/png' };
  r = await call({ url: 'https://cdn.example.com/pic.png' });
  ok('a link that is not a web page says so', r.code === 502 && r.body.code === 'not_a_page', JSON.stringify(r.body));

  reset();
  r = await call({ url: 'https://recipes.example.com/missing' });
  ok('a link that will not load says so', r.body.code === 'fetch_failed', JSON.stringify(r.body));

  /* ── v1.95: a recipe from a TikTok link ───────────────────────────────────
     A TikTok page is built by script, so its HTML has no recipe in it. The caption IS published,
     through a public key-free oEmbed endpoint, and a recipe TikTok usually puts the ingredients
     there. The host match is anchored to the END of the hostname, and that is the check that
     matters most here: a loose match would hand a URL down a different code path. */
  const CAP = 'Easy beef goulash: 2 yellow onions, 500g beef chuck, 3 tbsp paprika, 2 cups stock. Serves 4.';
  reset();
  tiktokOembed = { title: CAP };
  r = await call({ url: 'https://www.tiktok.com/@cook/video/123' });
  ok('a TikTok link is read', r.code === 200 && r.body.items.length === 1, JSON.stringify({ c: r.code, b: r.body }));
  /* SUPERSEDED by v3.66: TikTok took the caption out of its oEmbed reply in October 2026, so the video page is read first and
     oEmbed only when the pages gave nothing. Still protected: when oEmbed is asked, the video's address is percent-encoded. */
  const oe = calls.find(c => c.url.indexOf('https://www.tiktok.com/oembed?url=') === 0) || { url: '' };
  ok('…through the oEmbed endpoint when the video page gives nothing, with the video URL percent-encoded into it',
    oe.url.indexOf(encodeURIComponent('https://www.tiktok.com/@cook/video/123')) > 0, oe.url);
  ok('…the video page having been asked first', calls[0].url === 'https://www.tiktok.com/@cook/video/123', JSON.stringify(calls.map(c => c.url)));
  ok('…with the caption handed to the model as the text to parse',
    /beef chuck/.test(JSON.parse(calls[calls.length - 1].opts.body).messages[1].content),
    JSON.parse(calls[calls.length - 1].opts.body).messages[1].content.slice(0, 80));

  reset();
  tiktokOembed = { title: 'so good 😍' };
  r = await call({ url: 'https://vm.tiktok.com/ZM123/' });
  ok('a caption with no recipe in it says exactly that, rather than failing generically',
    r.code === 502 && r.body.code === 'no_caption', JSON.stringify({ c: r.code, b: r.body }));
  ok('…and the model is NOT called — parsing an empty caption invents a recipe',
    !calls.some(c => /api\.groq\.com|generativelanguage/.test(c.url)), JSON.stringify(calls.map(c => c.url)));   // SUPERSEDED by v3.66: the video page is asked before oEmbed, so there is more than one fetch

  /* The one that matters: a hostname that merely CONTAINS "tiktok.com" is not TikTok. */
  for (const host of ['tiktok.com.evil.example', 'evil-tiktok.com']) {
    reset();
    pages['https://' + host + '/x'] = { body: '<html><body><p>1 onion</p><p>2 carrots</p><p>Simmer twenty minutes and season to taste, then serve.</p></body></html>' };
    r = await call({ url: 'https://' + host + '/x' });
    ok(host + ' is NOT treated as TikTok — it goes down the ordinary page path',
      r.code === 200 && calls[0].url === 'https://' + host + '/x'
      && !calls.some(c => c.url.indexOf('oembed') >= 0), JSON.stringify(calls.map(c => c.url)));
  }

  reset();
  pages['https://recipes.example.com/soup'] = { body: '<html><body><h1>Soup</h1><p>1 onion</p><p>2 carrots</p><p>Simmer for twenty minutes and season to taste.</p></body></html>' };
  r = await call({ url: 'https://recipes.example.com/soup' });
  ok('an ordinary recipe link still goes down the page path, untouched by the TikTok branch',
    r.code === 200 && calls[0].url === 'https://recipes.example.com/soup'
    && !calls.some(c => c.url.indexOf('oembed') >= 0), JSON.stringify(calls.map(c => c.url)));

  // ── photos ────────────────────────────────────────────────────────────────
  reset();
  r = await call({ image: 'notanimage' });
  ok('something that is not a photo is refused', r.code === 400 && r.body.code === 'bad_image', JSON.stringify(r.body));

  reset();
  r = await call({ image: 'data:image/jpeg;base64,' + 'A'.repeat(3600000) });
  ok('a photo too big for the request is refused before it is sent',
    r.code === 413 && r.body.code === 'too_large', JSON.stringify({ c: r.code, b: r.body }));
  ok('…without calling out', calls.length === 0, calls.length);

  reset();
  r = await call({ image: IMG });
  ok('a photo is parsed', r.code === 200 && r.body.items.length === 1, JSON.stringify(r.body));
  const vb = JSON.parse(calls[0].opts.body);
  ok('…by the configured vision model', vb.model === 'test-vision-model', vb.model);
  ok('…sent as an image part, not as text', Array.isArray(vb.messages[0].content)
    && vb.messages[0].content.some(p => p.type === 'image_url' && p.image_url.url === IMG),
    JSON.stringify(vb.messages[0].content && vb.messages[0].content.map(p => p.type)));

  /* v2.57: a photo from the add sheet (kind "list") is read as things to buy; a recipe photo keeps the recipe prompt */
  reset();
  r = await call({ image: IMG, kind: 'list' });
  { const lb = JSON.parse(calls[0].opts.body); const txt = (lb.messages[0].content.find(p => p.type === 'text') || {}).text || '';
    ok('a photo with kind "list" sends the list prompt', r.code === 200 && /handwritten or printed shopping list/.test(txt), txt.slice(-160)); }
  reset();
  r = await call({ image: IMG });
  { const rb = JSON.parse(calls[0].opts.body); const txt = (rb.messages[0].content.find(p => p.type === 'text') || {}).text || '';
    ok('…and a photo alone still sends the recipe prompt', /The recipe is in the attached image/.test(txt) && !/handwritten or printed shopping list/.test(txt), txt.slice(-160)); }

  reset(); groqStatus = 404;
  r = await call({ image: IMG });
  ok('a vision model the account cannot use is named as such, not as a parse failure',
    r.code === 502 && r.body.code === 'vision_model', JSON.stringify(r.body));
  reset(); groqStatus = 404;
  r = await call({ text: 'onions' });
  ok('…while the same upstream failure on text stays generic', r.body.code === 'upstream', JSON.stringify(r.body));

  /* v1.91: Groq shut down llama-3.1-8b-instant on 2026-08-16 and this endpoint answered "Parse failed"
     to every call for three weeks. The upstream says exactly what happened; the only reason nobody
     could see it was that we threw the body away. Now it is read, logged, and named. */
  reset(); groqStatus = 400;
  groqErrBody = JSON.stringify({ error: { message: 'The model `llama-3.1-8b-instant` has been decommissioned', code: 'model_decommissioned' } });
  r = await call({ text: 'onions' });
  ok('a retired model is named, not hidden as a generic parse failure',
    r.code === 502 && r.body.code === 'model', JSON.stringify(r.body));
  ok('…without the upstream body reaching the client',
    !/llama|decommissioned/i.test(JSON.stringify(r.body)), JSON.stringify(r.body));

  /* v1.92: Google words the same thing entirely differently, and the whole value of naming this
     failure is lost if only one provider's phrasing is recognised. A wrong GEMINI_MODEL is the most
     likely way this endpoint breaks for someone setting it up, so it is the case that must not fall
     through to "couldn't read that". */
  reset(); groqStatus = 400;
  groqErrBody = JSON.stringify({ error: { code: 404, status: 'NOT_FOUND',
    message: 'models/gemini-9.9-flash is not found for API version v1beta, or is not supported for generateContent' } });
  r = await call({ text: 'onions' });
  ok('Google\'s wording for a model that is gone reaches the same message',
    r.code === 502 && r.body.code === 'model', JSON.stringify(r.body));

  reset(); groqStatus = 500; groqErrBody = 'gateway blew up';
  r = await call({ text: 'onions' });
  ok('…while any other upstream failure stays generic', r.body.code === 'upstream', JSON.stringify(r.body));

  /* The regex must not be so eager that a real content failure gets blamed on the model.
     SUPERSEDED by v1.93: a 503 used to read as a generic 'upstream'. It now reads as 'busy' — the
     model is queueing, which is a different thing to say and a different thing to do about it. What
     still has to hold is that it is NOT blamed on the model being gone. */
  reset(); groqStatus = 503; groqErrBody = 'upstream connect error or disconnect/reset before headers';
  r = await call({ text: 'onions' });
  ok('…and a transport failure is not blamed on the model being gone',
    r.body.code === 'busy' && r.body.code !== 'model', JSON.stringify(r.body));

  /* ── v1.93: an overloaded model is waited out, not reported ────────────────
     The production logs were full of `gemini 503 … "This model is currently experiencing high
     demand"`, and the app told people it could not read their list. A queue is not a failure of
     the input, and most of the time it clears in a second. */
  reset();
  modelQueue = [{ status: 503, body: JSON.stringify({ error: { code: 503, status: 'UNAVAILABLE', message: 'This model is currently experiencing high demand.' } }) }, { status: 200 }];
  r = await call({ text: 'onions' });
  ok('a 503 is retried, and a success on the second attempt is just a normal answer',
    r.code === 200 && r.body.items.length === 1, JSON.stringify({ c: r.code, b: r.body }));
  ok('…having actually called the model twice', calls.length === 2, calls.length);

  reset(); groqStatus = 503;
  groqErrBody = JSON.stringify({ error: { code: 503, status: 'UNAVAILABLE', message: 'This model is currently experiencing high demand. Please try again later.' } });
  r = await call({ text: 'onions' });
  ok('an overload that outlasts the retries is named "busy", not "upstream" and not "model"',
    r.code === 502 && r.body.code === 'busy', JSON.stringify(r.body));

  /* "Wait a moment" and "wait until tomorrow" are different advice, so they are different codes. */
  reset(); groqStatus = 429; groqErrBody = '{}';
  r = await call({ text: 'onions' });
  ok('a 429 is "quota", not "busy"', r.code === 502 && r.body.code === 'quota', JSON.stringify(r.body));

  reset(); groqStatus = 400;
  groqErrBody = JSON.stringify({ error: { code: 429, status: 'RESOURCE_EXHAUSTED', message: 'Quota exceeded for this model' } });
  r = await call({ text: 'onions' });
  ok('…and a body naming RESOURCE_EXHAUSTED is "quota" whatever the status was',
    r.code === 502 && r.body.code === 'quota', JSON.stringify(r.body));

  /* The retry loop is where a timeout is easiest to lose: the first draft of it dropped the abort
     signal the single-shot call used to carry. A model that accepts the connection and then goes
     quiet would hold the function open until Vercel killed it at 60s — and a 504 says nothing at
     all to the person waiting, which is the exact failure this version exists to remove. */
  reset();
  r = await call({ text: 'onions' });
  const sig = calls[0] && calls[0].opts && calls[0].opts.signal;
  ok('every model call carries an abort signal, so a silent model cannot hold the function open',
    !!sig && typeof sig.aborted === 'boolean', String(sig && sig.constructor && sig.constructor.name));

  /* And when that abort fires, it has to come back as a reachability failure rather than a hang. */
  reset();
  const prevFetch = globalThis.fetch;
  globalThis.fetch = async () => { const e = new Error('aborted'); e.name = 'AbortError'; throw e; };
  r = await call({ text: 'onions' });
  globalThis.fetch = prevFetch;
  ok('a model call that times out is reported, not left hanging',
    r.code === 502 && !!r.body.code, JSON.stringify(r.body));

  /* Retrying something that answers the same way every time only spends the function's clock. */
  reset(); groqStatus = 400;
  groqErrBody = JSON.stringify({ error: { message: 'The model `llama-3.1-8b-instant` has been decommissioned', code: 'model_decommissioned' } });
  r = await call({ text: 'onions' });
  ok('a model that is gone is still "model" under the retry logic',
    r.code === 502 && r.body.code === 'model', JSON.stringify(r.body));
  ok('…and is NOT retried — a permanent failure is answered once', calls.length === 1, calls.length);
  groqErrBody = '{}';

  reset();
  groqReply = '```json\n{"title":"Pie","servings":2,"items":[{"name":"apple","qty":3,"category":"fruit"}]}\n```';
  r = await call({ image: IMG });
  ok('a vision answer wrapped in a code fence is still read',
    r.code === 200 && r.body.items[0].name === 'apple', JSON.stringify(r.body));

  // ── a dish name, for a search result with no page behind it (v1.89) ──────
  reset();
  r = await call({ dish: 'Classic beef goulash' });
  ok('a named dish is written out', r.code === 200 && r.body.items.length === 1, JSON.stringify(r.body));
  const db = JSON.parse(calls[0].opts.body);
  /* SUPERSEDED by v1.91: was pinned to the retired llama-3.1-8b-instant — see the note above. */
  ok('…by the text model, not the vision one',
    db.model === 'test-text-model' && db.model !== process.env.GROQ_VISION_MODEL, db.model);
  ok('…told it is being given a NAME rather than a recipe',
    /name of a dish/i.test(db.messages[0].content), db.messages[0].content.slice(-140));
  ok('…with the dish as the user message', db.messages[1].content === 'Classic beef goulash', db.messages[1].content);

  reset();
  r = await call({ dish: '', text: 'onions and beef' });
  ok('an empty dish falls back to the text it was sent with', r.code === 200, JSON.stringify(r.body));
  ok('…using the ordinary recipe prompt', !/name of a dish/i.test(JSON.parse(calls[0].opts.body).messages[0].content));

  // ── the model's answer is untrusted ───────────────────────────────────────
  reset();
  groqReply = { title: 'x'.repeat(200), servings: 999999, items: [
    { name: 'y'.repeat(200), qty: -4, weight: 'z'.repeat(90), category: 'nonsense' },
    { name: '', qty: 1, category: 'fruit' },
    { name: 'leeks', qty: '3', category: 'VEGETABLE' },
  ] };
  r = await call({ text: 'anything' });
  const it = r.body.items;
  ok('a nonsense category becomes "others"', it[0].category === 'others', it[0].category);
  ok('a negative quantity becomes 1', it[0].qty === 1, it[0].qty);
  ok('runaway strings are cut to length',
    it[0].name.length === 60 && it[0].weight.length === 16 && r.body.title.length === 80,
    JSON.stringify({ n: it[0].name.length, w: it[0].weight.length, t: r.body.title.length }));
  ok('a nameless item is dropped', it.length === 2, JSON.stringify(it.map(x => x.name)));
  ok('a category in the wrong case is still recognised', it[1].category === 'vegetable', it[1].category);
  ok('a quantity sent as a string is read', it[1].qty === 3, it[1].qty);
  ok('an absurd serving count is clamped', r.body.servings === 99, r.body.servings);

  /* ── v2.01: the method comes back too ─────────────────────────────────────
     Steps are untrusted like everything else: an array of strings, trimmed, capped at 20 × 200. */
  reset();
  groqReply = { title: 'Stew', servings: 4, items: [{ name: 'onion', qty: 1, weight: '', category: 'vegetable' }],
    steps: ['  Chop   the onion. ', 'Simmer.'] };
  r = await call({ text: 'onions' });
  ok('v2.01: steps pass through, whitespace collapsed',
    JSON.stringify(r.body.steps) === JSON.stringify(['Chop the onion.', 'Simmer.']), JSON.stringify(r.body.steps));
  const sys = JSON.parse(calls[calls.length - 1].opts.body).messages[0].content;
  ok('v2.01: the prompt asks for "steps"', /"steps"/.test(sys), sys.slice(0, 60));

  reset(); groqReply = { title: 'Stew', servings: 4, items: [{ name: 'onion', qty: 1, weight: '', category: 'vegetable' }], steps: 'do stuff' };
  r = await call({ text: 'onions' });
  ok('v2.01: non-array steps become []', Array.isArray(r.body.steps) && r.body.steps.length === 0, JSON.stringify(r.body.steps));
  reset(); groqReply = { title: 'Stew', servings: 4, items: [{ name: 'onion', qty: 1, weight: '', category: 'vegetable' }], steps: [1, null, {}, '', '  ', 'Real'] };
  r = await call({ text: 'onions' });
  ok('v2.01: garbage entries in steps are dropped', JSON.stringify(r.body.steps) === '["Real"]', JSON.stringify(r.body.steps));
  reset(); groqReply = { title: 'Stew', servings: 4, items: [{ name: 'onion', qty: 1, weight: '', category: 'vegetable' }] };
  r = await call({ text: 'onions' });
  ok('v2.01: a reply with no steps gives []', Array.isArray(r.body.steps) && r.body.steps.length === 0, JSON.stringify(r.body.steps));
  reset(); groqReply = { title: 'Stew', servings: 4, items: [{ name: 'onion', qty: 1, weight: '', category: 'vegetable' }],
    steps: Array.from({ length: 30 }, (_, i) => 'step ' + i).concat([]) };
  groqReply.steps[0] = 'x'.repeat(500);
  r = await call({ text: 'onions' });
  ok('v2.01: more than 20 steps are capped at 20', r.body.steps.length === 20, r.body.steps.length);
  ok('v2.01: an overlong step is cut to 200', r.body.steps[0].length === 200, r.body.steps[0].length);

  reset();
  pages['https://recipes.example.com/howto'] = { body: `<html><head>
    <script type="application/ld+json">{"@type":"Recipe","name":"Soup","recipeIngredient":["1 onion"],
      "recipeInstructions":[{"@type":"HowToStep","text":"Brown the onion slowly."},
        {"@type":"HowToSection","itemListElement":[{"@type":"HowToStep","text":"Add stock and simmer."}]}]}<\/script>
    </head><body></body></html>` };
  r = await call({ url: 'https://recipes.example.com/howto' });
  const sent3 = JSON.parse(calls[calls.length - 1].opts.body).messages[1].content;
  ok('v2.01: JSON-LD HowToStep / HowToSection instructions reach the model as a Method block',
    /Method:/.test(sent3) && /Brown the onion slowly/.test(sent3) && /Add stock and simmer/.test(sent3), sent3.slice(0, 200));
  reset();
  pages['https://recipes.example.com/plainsteps'] = { body: `<html><head>
    <script type="application/ld+json">{"@type":"Recipe","name":"Soup","recipeIngredient":["1 onion"],
      "recipeInstructions":"Boil the water. Add everything."}<\/script>
    </head><body></body></html>` };
  r = await call({ url: 'https://recipes.example.com/plainsteps' });
  const sent4 = JSON.parse(calls[calls.length - 1].opts.body).messages[1].content;
  ok('v2.01: a plain-string recipeInstructions reaches the model too',
    /Method:/.test(sent4) && /Boil the water/.test(sent4), sent4.slice(0, 200));

  /* ── v3.61: the cover picture ─────────────────────────────────────────── */
  const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 0xff, 0xd9]);
  const ldPage = (img) => `<html><head><script type="application/ld+json">{"@type":"Recipe","name":"Soup","image":${JSON.stringify(img)},
    "recipeIngredient":["1 onion","2 cups stock"]}<\/script></head><body></body></html>`;
  reset();
  pages['https://recipes.example.com/pic1'] = { body: ldPage([{ '@type': 'ImageObject', url: '/img/soup.jpg' }]) };
  pages['https://recipes.example.com/img/soup.jpg'] = { body: JPG, type: 'image/jpeg' };
  r = await call({ url: 'https://recipes.example.com/pic1' });
  ok('v3.61: a JSON-LD ImageObject with a relative url comes back as the recipe\'s picture, a data: URL',
    r.code === 200 && r.body.pic === 'data:image/jpeg;base64,' + JPG.toString('base64'), JSON.stringify({ c: r.code, pic: String(r.body.pic).slice(0, 60) }));
  ok('…alongside the recipe itself', r.body.items && r.body.items.length === 1, JSON.stringify(r.body.items));

  reset();
  pages['https://recipes.example.com/og'] = { body: `<html><head><meta property="og:image" content="https://cdn.example.com/a.png?w=1&amp;h=2">
    </head><body><p>Pancakes. 2 eggs, 1 cup flour, 1 cup milk, a pinch of salt and butter for the pan.</p></body></html>` };
  pages['https://cdn.example.com/a.png?w=1&h=2'] = { body: JPG, type: 'image/png' };
  r = await call({ url: 'https://recipes.example.com/og' });
  ok('v3.61: with no JSON-LD picture, the page\'s og:image is used (its &amp; decoded)',
    r.code === 200 && /^data:image\/png;base64,/.test(r.body.pic || ''), JSON.stringify({ c: r.code, pic: String(r.body.pic).slice(0, 40) }));

  for (const [label, img, setup] of [
    ['on a private address', 'http://169.254.169.254/latest/meta-data.jpg', () => {}],
    ['that redirects inward', 'https://cdn.example.com/hop.jpg', () => { pages['https://cdn.example.com/hop.jpg'] = { redirect: 'http://10.0.0.5/x.jpg' }; }],
    ['that is an svg', 'https://cdn.example.com/x.svg', () => { pages['https://cdn.example.com/x.svg'] = { body: '<svg onload="alert(1)"/>', type: 'image/svg+xml' }; }],
    /* SUPERSEDED by v3.63: the cap rose from 700 KB to 1.5 MB (recipe blogs' hero photos), so "too big" is now 1.6 MB */
    ['that is too big', 'https://cdn.example.com/big.jpg', () => { pages['https://cdn.example.com/big.jpg'] = { body: Buffer.alloc(1600000, 1), type: 'image/jpeg' }; }],
    ['that is missing', 'https://cdn.example.com/gone.jpg', () => {}],
  ]) {
    reset();
    pages['https://recipes.example.com/bad'] = { body: ldPage(img) };
    setup();
    r = await call({ url: 'https://recipes.example.com/bad' });
    ok('v3.61: a picture ' + label + ' is left out, and the import still succeeds',
      r.code === 200 && r.body.items.length === 1 && !('pic' in r.body)
      && !calls.some(c => /169\.254|10\.0\.0\.5/.test(c.url)), JSON.stringify({ c: r.code, b: Object.keys(r.body), calls: calls.map(c => c.url) }));
  }

  reset();
  tiktokOembed = { title: CAP, thumbnail_url: 'https://p16-sign.tiktokcdn.com/cover.jpeg' };
  pages['https://p16-sign.tiktokcdn.com/cover.jpeg'] = { body: JPG, type: 'image/jpeg' };
  r = await call({ url: 'https://www.tiktok.com/@cook/video/123' });
  ok('v3.61: a TikTok\'s thumbnail comes back as the recipe\'s picture',
    r.code === 200 && /^data:image\/jpeg;base64,/.test(r.body.pic || ''), JSON.stringify({ c: r.code, pic: String(r.body.pic).slice(0, 40) }));

  reset();
  tiktokOembed = { title: 'Best pasta ever 🍝 #dinner', thumbnail_url: 'https://p16-sign.tiktokcdn.com/cover.jpeg' };
  pages['https://p16-sign.tiktokcdn.com/cover.jpeg'] = { body: JPG, type: 'image/jpeg' };
  r = await call({ url: 'https://vm.tiktok.com/ZM9/' });
  ok('v3.61: a no_caption error carries the short caption and the picture, so the app can offer them',
    r.code === 502 && r.body.code === 'no_caption' && r.body.caption === 'Best pasta ever 🍝 #dinner' && /^data:image\/jpeg;base64,/.test(r.body.pic || ''),
    JSON.stringify({ c: r.code, code: r.body.code, cap: r.body.caption, pic: !!r.body.pic }));
  ok('…and the model is still not called', !calls.some(c => /api\.groq\.com|generativelanguage/.test(c.url)), JSON.stringify(calls.map(c => c.url)));

  /* ── v3.63: more than one candidate, and a picture on its own ─────────────── */
  reset();
  pages['https://recipes.example.com/many'] = { body: ldPage(['https://cdn.example.com/huge.jpg', 'https://cdn.example.com/small.jpg']) };
  pages['https://cdn.example.com/huge.jpg'] = { body: Buffer.alloc(1600000, 1), type: 'image/jpeg' };
  pages['https://cdn.example.com/small.jpg'] = { body: JPG, type: 'image/jpeg' };
  r = await call({ url: 'https://recipes.example.com/many' });
  ok('v3.63: when the first picture is too big, the next one is used',
    r.code === 200 && r.body.pic === 'data:image/jpeg;base64,' + JPG.toString('base64'), JSON.stringify({ c: r.code, pic: String(r.body.pic).slice(0, 40), calls: calls.map(c => c.url) }));
  const picCall = calls.find(c => c.url === 'https://cdn.example.com/huge.jpg');
  const acc = picCall && picCall.opts && picCall.opts.headers ? String(picCall.opts.headers.accept || '') : '';
  ok('v3.63: a picture is asked for without avif (the app cannot shrink it)', !!acc && !/avif/i.test(acc), acc);

  reset();
  pages['https://recipes.example.com/avif'] = { body: `<html><head><script type="application/ld+json">{"@type":"Recipe","name":"Bread","image":"https://cdn.example.com/b.avif",
    "recipeIngredient":["500 g bread flour","350 g water","100 g active starter","10 g salt"]}<\/script><meta property="og:image" content="https://cdn.example.com/b.jpg"></head><body></body></html>` };
  pages['https://cdn.example.com/b.avif'] = { body: JPG, type: 'image/avif' };
  pages['https://cdn.example.com/b.jpg'] = { body: JPG, type: 'image/jpeg' };
  r = await call({ url: 'https://recipes.example.com/avif' });
  ok('v3.63: a picture of a type the app cannot read falls through to og:image',
    r.code === 200 && /^data:image\/jpeg;base64,/.test(r.body.pic || ''), JSON.stringify({ c: r.code, pic: String(r.body.pic).slice(0, 40) }));

  reset();
  pages['https://recipes.example.com/pic1'] = { body: ldPage([{ '@type': 'ImageObject', url: '/img/soup.jpg' }]) };
  pages['https://recipes.example.com/img/soup.jpg'] = { body: JPG, type: 'image/jpeg' };
  r = await call({ url: 'https://recipes.example.com/pic1', picOnly: true });
  ok('v3.63: picOnly gives back the picture and nothing else',
    r.code === 200 && r.body.pic === 'data:image/jpeg;base64,' + JPG.toString('base64') && Object.keys(r.body).join() === 'pic', JSON.stringify({ c: r.code, b: Object.keys(r.body) }));
  ok('…and never calls the model', !calls.some(c => /api\.groq\.com|generativelanguage/.test(c.url)), JSON.stringify(calls.map(c => c.url)));

  reset();
  tiktokOembed = { title: 'Best pasta ever 🍝 #dinner', thumbnail_url: 'https://p16-sign.tiktokcdn.com/cover.jpeg' };
  pages['https://p16-sign.tiktokcdn.com/cover.jpeg'] = { body: JPG, type: 'image/jpeg' };
  r = await call({ url: 'https://www.tiktok.com/@cook/video/9', picOnly: true });
  ok('v3.63: picOnly finds a TikTok\'s cover even when its caption has no recipe',
    r.code === 200 && /^data:image\/jpeg;base64,/.test(r.body.pic || ''), JSON.stringify({ c: r.code, code: r.body.code }));

  reset();
  pages['https://recipes.example.com/nopic'] = { body: `<html><head></head><body><p>Pancakes. 2 eggs, 1 cup flour, 1 cup milk, a pinch of salt and butter for the pan.</p></body></html>` };
  r = await call({ url: 'https://recipes.example.com/nopic', picOnly: true });
  ok('v3.63: picOnly on a page with no picture says no_pic (a 404, not a reported failure)',
    r.code === 404 && r.body.code === 'no_pic', JSON.stringify({ c: r.code, b: r.body }));

  reset();
  r = await call({ url: 'http://169.254.169.254/latest/', picOnly: true });
  ok('v3.63: picOnly keeps the page guards (no private address)',
    r.code === 400 && !calls.some(c => /169\.254/.test(c.url)), JSON.stringify({ c: r.code, b: r.body, calls: calls.map(c => c.url) }));

  /* ── v3.86: a site's icon and name, for the Link box ────────────────────────── */
  const PNG = Buffer.from('iVBORw0KGgo=', 'base64'), iconPage = head => `<html><head>${head}</head><body><p>Pancakes. 2 eggs, 1 cup flour, 1 cup milk, a pinch of salt and butter for the pan.</p></body></html>`;
  reset();
  pages['https://recipes.example.com/soup'] = { body: iconPage('<link rel="icon" href="/fav-32.png" sizes="32x32"><link href="/touch.png?a=1&amp;b=2" rel="apple-touch-icon"><link rel="icon" type="image/svg+xml" href="/i.svg"><meta property="og:site_name" content="Soup &amp; Co">') };
  pages['https://recipes.example.com/touch.png?a=1&b=2'] = { body: PNG, type: 'image/png' };
  r = await call({ url: 'https://recipes.example.com/soup', iconOnly: true });
  ok('v3.86: iconOnly gives back the home-screen icon and the site\'s name, nothing else', r.code === 200 && r.body.icon === 'data:image/png;base64,' + PNG.toString('base64') && r.body.site === 'Soup & Co' && Object.keys(r.body).length === 2, JSON.stringify(r.body));
  ok('…without the model', !calls.some(c => /api\.groq\.com|generativelanguage/.test(c.url)), JSON.stringify(calls.map(c => c.url)));
  reset();
  pages['https://recipes.example.com/plain'] = { body: iconPage('<link rel="icon" href="/i.svg">') };
  pages['https://recipes.example.com/i.svg'] = { body: Buffer.from('<svg/>'), type: 'image/svg+xml' };
  pages['https://recipes.example.com/favicon.ico'] = { body: PNG, type: 'image/x-icon' };
  r = await call({ url: 'https://recipes.example.com/plain', iconOnly: true });
  ok('v3.86: with only an svg named, the browser\'s usual addresses are tried, and an svg is never passed on', r.code === 200 && /^data:image\/x-icon;base64,/.test(r.body.icon || '') && !calls.some(c => /i\.svg/.test(c.url)), JSON.stringify({ b: r.body, calls: calls.map(c => c.url) }));
  reset();
  pages['https://recipes.example.com/none'] = { body: iconPage('') };
  r = await call({ url: 'https://recipes.example.com/none', iconOnly: true });
  ok('v3.86: a site with neither says no_icon (a 404, not a reported failure)', r.code === 404 && r.body.code === 'no_icon', JSON.stringify(r.body));
  reset();
  r = await call({ url: 'https://www.tiktok.com/@cook/video/9', iconOnly: true });
  const soc = calls.length; r = await call({ url: 'http://169.254.169.254/latest/', iconOnly: true });
  ok('v3.86: iconOnly never opens a social site, nor a private address', soc === 0 && r.code === 400 && calls.length === 0, JSON.stringify({ c: r.code, calls: calls.map(c => c.url) }));

  /* ── v3.66: a TikTok is read from its public page; oEmbed no longer carries a caption ───────
     WHAT THESE HAVE TO PROVE: a short share link is followed to the video, and only on TikTok's own hosts; the caption comes from
     the page's data (line by line when it is there), then from the embed page; a caption without amounts is completed by the video's
     own subtitles, never by a machine translation; a browser check is reported, not answered; nothing is invented. */
  const BARE = { version: '1.0', type: 'video', html: '<iframe></iframe>', provider_name: 'TikTok', embed_type: 'video' };   // what oEmbed answers now
  const VID = '7600000000000000001', VPAGE = 'https://www.tiktok.com/@baker/video/' + VID;
  const LINES = ['Sunday flatbread', 'Ingredients', '* 400g bread flour (I use stoneground)', '* 300g warm water', '* 10g salt', 'Method', '1. Mix everything and rest for 30 minutes.', '2. Bake at 220C for 15 minutes.'];
  const video = (over) => Object.assign({ id: VID, desc: LINES.join(' '), contents: LINES.map(desc => ({ desc })), video: { cover: 'https://p16-sign.tiktokcdn-us.com/c.jpeg', subtitleInfos: [] } }, over);
  const ttPage = (item) => '<html><body><script id="__UNIVERSAL_DATA_FOR_REHYDRATION__" type="application/json">' + JSON.stringify({ __DEFAULT_SCOPE__: { 'webapp.app-context': { language: 'en' },
    'webapp.video-detail': { statusCode: 0, itemInfo: { itemStruct: item } }, 'webapp.recommend': { items: [{ id: '999', desc: 'SOMEONE ELSE 500g sugar '.repeat(30), video: { cover: 'x' } }] } } }) + '<\/script></body></html>';
  const sentText = () => { const c = calls.find(x => /api\.groq\.com|generativelanguage/.test(x.url)); return c ? JSON.parse(c.opts.body).messages[1].content : ''; };
  const asked = () => { const c = calls.find(x => /api\.groq\.com|generativelanguage/.test(x.url)); return c ? JSON.parse(c.opts.body).messages[0].content : ''; };   // the instructions sent with it
  const cover = () => { pages['https://p16-sign.tiktokcdn-us.com/c.jpeg'] = { body: JPG, type: 'image/jpeg' }; };

  reset(); tiktokOembed = BARE; cover();
  pages['https://vt.tiktok.com/ZSabc/'] = { redirect: VPAGE + '?_r=1&_t=xyz' };
  pages[VPAGE + '?_r=1&_t=xyz'] = { body: ttPage(video()) };
  r = await call({ url: 'https://vt.tiktok.com/ZSabc/' });
  ok('v3.66: a short share link is followed to the video and its caption read from the page', r.code === 200 && /400g bread flour/.test(sentText()) && /Bake at 220C/.test(sentText()), JSON.stringify({ c: r.code, t: sentText().slice(0, 90) }));
  ok('…line by line, as it was written', sentText().split('\n').length === LINES.length, sentText());
  ok('…never another video\'s caption from the same page', !/SOMEONE ELSE/.test(sentText()), sentText().slice(0, 120));
  ok('…with the video\'s cover as the picture', /^data:image\/jpeg;base64,/.test(r.body.pic || ''), String(r.body.pic).slice(0, 30));
  ok('…and oEmbed is not asked when the page had it all', !calls.some(c => /oembed/.test(c.url)), JSON.stringify(calls.map(c => c.url)));

  reset(); tiktokOembed = BARE; cover();
  pages[VPAGE] = { body: '<html><body>Please wait...<p id="cs" class="eyJ2Ijp7fX0="></p></body></html>' };
  pages['https://www.tiktok.com/embed/v2/' + VID] = { body: '<html><body><script id="__FRONTITY_CONNECT_STATE__" type="application/json">' + JSON.stringify({ source: { data: { x: { videoData: { itemInfos: { id: VID, text: LINES.join(' '), covers: ['https://p16-sign.tiktokcdn-us.com/c.jpeg'] } } } } } }) + '<\/script></body></html>' };
  r = await call({ url: VPAGE });
  ok('v3.66: when the video page gives nothing, the public embed page is read', r.code === 200 && /400g bread flour/.test(sentText()) && /^data:image/.test(r.body.pic || ''), JSON.stringify({ c: r.code, calls: calls.map(c => c.url) }));

  reset(); tiktokOembed = BARE;
  pages[VPAGE] = { body: '<html><body>Please wait...<p id="cs" class="eyJ2Ijp7fX0="></p></body></html>' };
  const tl = []; const err0 = console.error; console.error = (m) => tl.push(String(m));
  r = await call({ url: VPAGE }); console.error = err0;
  ok('v3.66: a page that asks for a browser check is a failure with its reason in the log, not "caption too short"',
    r.code === 502 && r.body.code === 'fetch_failed' && tl.some(l => /page challenge/.test(l) && /oembed without a caption/.test(l)) && !tl.some(l => l.indexOf(VID) >= 0), JSON.stringify({ b: r.body, tl }));
  ok('…asked for once and not again, with the model never called', calls.filter(c => c.url === VPAGE).length === 1 && !sentText(), JSON.stringify(calls.map(c => c.url)));

  reset(); tiktokOembed = BARE; cover();
  const subs = [{ Url: 'https://v16-webapp.tiktok.com/mt.vtt', LanguageCodeName: 'fra-FR', Format: 'webvtt', Source: 'MT' }, { Url: 'https://v16-webapp.tiktok.com/en.vtt', LanguageCodeName: 'eng-US', Format: 'webvtt', Source: 'ASR' }];
  pages[VPAGE] = { body: ttPage(video({ desc: 'The best flatbread 🍞 #bread', contents: [], video: { cover: 'https://p16-sign.tiktokcdn-us.com/c.jpeg', subtitleInfos: subs } })) };
  pages['https://v16-webapp.tiktok.com/en.vtt'] = { type: 'text/vtt', body: 'WEBVTT\n\n00:00:00.000 --> 00:00:02.000\nfour hundred grams of flour\n\n00:00:02.000 --> 00:00:04.000\nthree hundred of warm water\n\n00:00:04.000 --> 00:00:06.000\nrest it for half an hour' };
  r = await call({ url: VPAGE });
  ok('v3.66: a caption without the recipe is completed by what is said in the video', r.code === 200 && /four hundred grams of flour three hundred of warm water rest it/.test(sentText()) && !/-->|WEBVTT/.test(sentText()), sentText());
  ok('…from the original subtitles, not a machine translation', !calls.some(c => /mt\.vtt/.test(c.url)), JSON.stringify(calls.map(c => c.url)));

  reset(); tiktokOembed = BARE;
  pages[VPAGE] = { body: ttPage(video({ desc: 'yum', contents: [], video: { cover: '', subtitleInfos: [{ Url: 'http://169.254.169.254/latest/', Format: 'webvtt', Source: 'ASR' }, { Url: 'https://evil.example/x.vtt', Format: 'webvtt', Source: 'x' }] } })) };
  r = await call({ url: VPAGE });
  ok('v3.66: a subtitle address off TikTok\'s own hosts is never fetched', r.body.code === 'no_caption' && !calls.some(c => /169\.254|evil\.example/.test(c.url)), JSON.stringify(calls.map(c => c.url)));

  reset(); tiktokOembed = BARE;
  pages['https://vt.tiktok.com/ZSaway/'] = { redirect: 'https://evil.example/' };
  pages['https://evil.example/'] = { body: ttPage(video()) };
  r = await call({ url: 'https://vt.tiktok.com/ZSaway/' });
  ok('v3.66: a share link that leaves TikTok is not followed', r.code === 502 && !calls.some(c => /evil\.example/.test(c.url)), JSON.stringify(calls.map(c => c.url)));

  reset(); tiktokOembed = BARE; cover();
  const PHOTO = 'https://www.tiktok.com/@baker/photo/' + VID;
  pages[PHOTO] = { body: ttPage({ id: VID, desc: LINES.join(' '), imagePost: { images: [{ imageURL: { urlList: ['https://p16-sign.tiktokcdn-us.com/c.jpeg'] } }] } }) };
  r = await call({ url: PHOTO });
  ok('v3.66: a photo post is read too, with its first photo', r.code === 200 && /400g bread flour/.test(sentText()) && /^data:image/.test(r.body.pic || ''), JSON.stringify({ c: r.code }));

  /* ── v3.66: { full: true } — what a recipe page shows ─────────────────────── */
  const FULLTEXT = LINES.join('\n');
  const RICH = { title: 'Sunday flatbread', servings: 6, about: ' A crisp   flatbread. ', minutes: 75, minutesStated: false, diet: ['vegan', 'keto'],
    items: [{ name: 'bread flour', qty: 1, weight: '400g', category: 'bulk', said: '* 400g bread flour (I use stoneground)' }, { name: 'salt', qty: 1, weight: '10g', category: 'bulk', said: 'a generous pinch of sea salt' }], steps: ['x'.repeat(350)] };
  reset(); groqReply = RICH;
  r = await call({ text: FULLTEXT, full: true });
  ok('v3.66: full brings the line about the dish, its time and its diet', r.body.about === 'A crisp flatbread.' && r.body.minutes === 75 && r.body.minutesEst === true && JSON.stringify(r.body.diet) === '["vegan","vegetarian"]', JSON.stringify(r.body).slice(0, 300));
  ok('…an ingredient\'s own words when the text really has them', r.body.items[0].said === '400g bread flour (I use stoneground)', JSON.stringify(r.body.items));
  ok('…and not when the model made the quotation up', !('said' in r.body.items[1]), JSON.stringify(r.body.items[1]));
  ok('…and longer steps, still capped', r.body.steps[0].length === 350, String(r.body.steps[0].length));
  /* v3.79 (O: "make sure the ingredient is clear"): every choice a line offers is asked for, and a long list is cut between two words */
  ok('v3.79: the reader is asked for the kind, the state and every choice', /every choice it offers/.test(asked()), asked().slice(0, 200));
  { const CH = '* Toppings of your choice: ' + Array.from({ length: 40 }, (_, i) => 'topping' + (i + 1)).join(', ');
    reset(); groqReply = { title: 'Bread', servings: 6, items: [{ name: 'toppings', qty: 1, weight: '', category: 'others', said: CH }], steps: ['Bake.'] };
    r = await call({ text: LINES.join('\n') + '\n' + CH, full: true }); const s = r.body.items[0].said || '';
    ok('…and a long list keeps as many as fit, whole', s.length > 160 && s.length <= 240 && /topping\d+,?$/.test(s) && CH.includes(s) && /[,\s]/.test(CH[CH.indexOf(s) + s.length]), JSON.stringify(s)); }
  reset(); groqReply = RICH;
  r = await call({ text: FULLTEXT });
  ok('v3.66: without full the reply is what it always was (Smart add, an older app)', Object.keys(r.body).join() === 'title,servings,items,steps' && !('said' in r.body.items[0]) && r.body.steps[0].length === 200, Object.keys(r.body).join());
  reset(); groqReply = Object.assign({}, RICH, { minutes: -5, diet: 'vegan', about: null });
  r = await call({ text: FULLTEXT, full: true });
  ok('v3.66: nonsense in the extra fields becomes nothing', r.body.minutes === 0 && r.body.minutesEst === false && r.body.diet.length === 0 && r.body.about === '', JSON.stringify(r.body).slice(0, 200));

  /* ── v3.64: YouTube, Instagram and Facebook read by the post's own words ── */
  reset();
  const ytDesc = 'Easy chicken curry. Ingredients: 500g chicken thighs, 1 onion, 2 tbsp curry paste, 400ml coconut milk. Method: fry, simmer 20 min.';
  pages['https://www.youtube.com/watch?v=abc123'] = { body: `<html><head><meta property="og:title" content="Chicken curry in 20 minutes"><meta property="og:image" content="https://i.ytimg.com/vi/abc123/hq.jpg">
    </head><body><div>Sign in to YouTube</div><script>var ytInitialPlayerResponse = {"videoDetails":{"shortDescription":${JSON.stringify(ytDesc)}}};<\/script></body></html>` };
  pages['https://i.ytimg.com/vi/abc123/hq.jpg'] = { body: JPG, type: 'image/jpeg' };
  r = await call({ url: 'https://www.youtube.com/watch?v=abc123' });
  const ytSent = (calls.find(c => /api\.groq\.com|generativelanguage/.test(c.url)) || { opts: { body: '{"messages":[{},{"content":""}]}' } });
  const ytText = JSON.parse(ytSent.opts.body).messages[1].content;
  ok('v3.64: a YouTube link is read from its title and description, not the page around it',
    r.code === 200 && /coconut milk/.test(ytText) && /Chicken curry in 20 minutes/.test(ytText) && !/Sign in to YouTube/.test(ytText), ytText.slice(0, 160));
  ok('…with the video\'s picture', /^data:image\/jpeg;base64,/.test(r.body.pic || ''), JSON.stringify({ c: r.code, pic: String(r.body.pic).slice(0, 30) }));

  reset();
  pages['https://www.instagram.com/p/XYZ/'] = { body: `<html><head><meta property="og:title" content="Cook on Instagram"><meta property="og:description" content="120 likes - cook: Lemon pasta &#x1f34b; Ingredients: 200g spaghetti, 1 lemon, 50g parmesan, 2 tbsp butter, black pepper. Boil, toss, serve.">
    <meta property="og:image" content="https://cdn.example.com/ig.jpg"></head><body>Log in to see more</body></html>` };
  pages['https://cdn.example.com/ig.jpg'] = { body: JPG, type: 'image/jpeg' };
  r = await call({ url: 'https://www.instagram.com/p/XYZ/' });
  const igSent = calls.find(c => /api\.groq\.com|generativelanguage/.test(c.url));
  const igText = igSent ? JSON.parse(igSent.opts.body).messages[1].content : '';
  ok('v3.64: an Instagram post is read from its caption (og:description), never the log-in page',
    r.code === 200 && /200g spaghetti/.test(igText) && !/Log in to see more/.test(igText), igText.slice(0, 160));

  reset();
  pages['https://www.facebook.com/watch/?v=9'] = { body: `<html><head><meta property="og:title" content="Facebook"><meta property="og:image" content="https://cdn.example.com/fb.jpg"></head><body>You must log in to continue. Log in with your phone number or email address to see posts and photos from friends.</body></html>` };
  pages['https://cdn.example.com/fb.jpg'] = { body: JPG, type: 'image/jpeg' };
  r = await call({ url: 'https://www.facebook.com/watch/?v=9' });
  ok('v3.64: a Facebook post that shows only a log-in wall is no_caption, with its picture, and the model is not called',
    r.code === 502 && r.body.code === 'no_caption' && /^data:image\/jpeg;base64,/.test(r.body.pic || '') && !calls.some(c => /api\.groq\.com|generativelanguage/.test(c.url)),
    JSON.stringify({ c: r.code, code: r.body.code, pic: !!r.body.pic }));

  /* ── v3.82: O shared eight Instagram posts; each came back with no caption at all, and the app said the caption "doesn't list the ingredients". ── */
  const seen81 = [], e81 = console.error; console.error = (m) => seen81.push(String(m));
  for (const [what, head] of [['no words at all', ''], ['only the site\'s own name', '<meta property="og:title" content="Instagram"><meta property="og:description" content="">'], ['a sign-in title', '<meta property="og:title" content="Log in • Instagram">']]) {
    reset(); pages['https://www.instagram.com/reel/HID/'] = { body: '<html><head>' + head + '</head><body><div id="app"></div></body></html>' };
    r = await call({ url: 'https://www.instagram.com/reel/HID/' });
    ok('v3.82: Instagram gives ' + what + ': the answer says the caption was hidden', r.code === 502 && r.body.code === 'no_caption' && r.body.hidden === true && !r.body.caption, JSON.stringify(r.body));
  }
  ok('…and one fixed line per failed read says which site and why, never the address', seen81.filter(m => m === '[read] instagram: caption hidden').length === 3 && !seen81.some(m => /HID/.test(m)), JSON.stringify(seen81));
  for (const [t, hid] of [['簡単な餃子', false], ['Soup!', false], ['', true]]) {
    reset(); pages['https://www.instagram.com/reel/SH/'] = { body: '<html><head><meta property="og:title" content="' + t + '"></head><body></body></html>' };
    r = await call({ url: 'https://www.instagram.com/reel/SH/' });
    ok('v3.82: a short caption is still a caption ("' + t + '")', r.body.code === 'no_caption' && !!r.body.hidden === hid && (hid || r.body.caption === t), JSON.stringify(r.body));
  }
  reset(); seen81.length = 0; groqReply = { title: 'My day', servings: 4, items: [], steps: [] };
  tiktokOembed = { title: 'Come and spend the day with me in the kitchen, full recipe is on my website, link in bio' };
  r = await call({ url: 'https://www.tiktok.com/@cook/video/123' });
  ok('v3.82: a caption that comes through without a recipe in it is written down too (it left no trace before)', r.code === 200 && r.body.items.length === 0 && seen81.includes('[read] tiktok: no ingredients in its text'), JSON.stringify([r.body, seen81]));
  console.error = e81; reset();

  reset();
  pages['https://www.youtube.example.com/watch'] = { body: '<html><body><p>Pancakes. 2 eggs, 1 cup flour, 1 cup milk, a pinch of salt and butter for the pan.</p></body></html>' };
  r = await call({ url: 'https://www.youtube.example.com/watch' });
  ok('v3.64: a look-alike host ("youtube.example.com") is an ordinary page, not YouTube', r.code === 200, JSON.stringify({ c: r.code, b: r.body.code }));

  reset();
  pages['https://blocky.example.com/recipes/secret-path?token=abc'] = { body: 'denied', status: 403 };
  const logs = []; const realErr = console.error; console.error = (m) => logs.push(String(m));
  r = await call({ url: 'https://blocky.example.com/recipes/secret-path?token=abc' });
  console.error = realErr;
  const line = logs.find(l => /page fetch/.test(l)) || '';
  ok('v3.61: a fetch_failed log line says which kind and on which site',
    r.body.code === 'fetch_failed' && /\(status 403\)/.test(line) && / on blocky\.example\.com$/.test(line), line);
  ok('…and never the path or query', !/secret-path|token/.test(logs.join('\n')), logs.join(' | '));
  reset();
  pages['https://script.example.com/r'] = { body: '<html><body><div id="app"></div><script src="x.js"></script></body></html>' };
  logs.length = 0; console.error = (m) => logs.push(String(m));
  r = await call({ url: 'https://script.example.com/r' });
  console.error = realErr;
  ok('v3.61: a page with almost no text says so in the log', r.body.code === 'fetch_failed' && logs.some(l => /too little text/.test(l)), logs.join(' | '));

  /* ── v3.98: a cookbook's page: two amounts, the cuisine, and where the dish is in the photo ─────────────────────── */
  {
    const PAGE = 'data:image/jpeg;base64,' + 'A'.repeat(200), two = { title: 'Soup', servings: 6, items: [{ name: 'onions', qty: 1, weight: '750 g (1 lb 10 oz)', category: 'vegetable' }], steps: [], cuisine: 'French' };
    const said = [], realLog = console.log, ask = async (reply, body) => { reset(); groqReply = reply; console.log = (m) => said.push(String(m)); const x = await call(body); console.log = realLog; return x; };
    const sentText = () => { const m = JSON.parse(calls[calls.length - 1].opts ? calls[calls.length - 1].opts.body : calls[calls.length - 1].body).messages; return m.map((q) => Array.isArray(q.content) ? q.content.map((c) => c.text || '').join(' ') : q.content).join(' '); };
    r = await ask(Object.assign({ reads: 'down', dish: [184, 165, 751, 654] }, two), { image: PAGE, full: true, both: true });
    ok('v3.98: an amount in two systems comes back whole when the app can choose', r.body.items[0].weight === '750 g (1 lb 10 oz)', r.body.items[0].weight);
    ok('…with the cuisine, the way the page is turned, and the dish\'s box as left, top, right, bottom', r.body.cuisine === 'French' && JSON.stringify(r.body.photo) === '{"reads":"down","box":[0.165,0.184,0.654,0.751]}', JSON.stringify(r.body.photo));
    ok('…and only the shape is logged, nothing that was read', said.some((m) => /dish found, text runs down/.test(m)) && !/onion|soup|french/i.test(said.join()), said.join(' | '));
    const words = sentText(); ok('the photo is asked about all three', /two systems/.test(words) && /"cuisine"/.test(words) && /bounding box \[ymin, xmin, ymax, xmax\]/.test(words));
    const bad = []; for (const [n, x] of Object.entries({ none: null, words: 'top left', three: [1, 2, 3], outside: [0, 0, 1400, 500], backwards: [700, 700, 100, 100], tiny: [10, 10, 60, 60], notNumbers: ['a', 0, 500, 500] })) { r = await ask(Object.assign({ reads: 'sideways', dish: x }, two), { image: PAGE, full: true }); if (JSON.stringify(r.body.photo) !== '{"reads":""}') bad.push(n + JSON.stringify(r.body.photo)); }
    ok('a box or a direction that makes no sense is left out', !bad.length, bad.join());
    r = await ask(Object.assign({ reads: 'across', dish: { box_2d: [100, 0, 900, 1000] } }, two), { image: PAGE, full: true }); ok('a box under its own name is read too', JSON.stringify(r.body.photo.box) === '[0,0.1,1,0.9]', JSON.stringify(r.body.photo));
    ok('an app that does not ask for both amounts gets what it always did', r.body.items[0].weight.length <= 16 && !/two systems/.test(sentText()));
    r = await ask(Object.assign({}, two, { cuisine: 'Klingon' }), { text: 'Soup. 750 g (1 lb 10 oz) onions, 2 litres stock. Simmer it for one hour.', full: true, both: true }); ok('a cuisine that is not on the list is dropped, and a text has no photo part', !('cuisine' in r.body) && !('photo' in r.body), JSON.stringify(r.body).slice(0, 160));
    r = await ask(two, { image: PAGE, kind: 'list' }); ok('a photo of a shopping list is asked, and answered, as before', !('photo' in r.body) && !('cuisine' in r.body) && !/bounding box/.test(sentText()));
    const list = (f) => /CUISINES = \[([\s\S]*?)\]/.exec(require('fs').readFileSync(require('path').join(__dirname, f), 'utf8'))[1].match(/[A-Z][A-Za-z ]+/g).join();
    ok('the app and the reader know the same cuisines', list('../../api/recipe.js') === list('../../js/plan.js'), list('../../js/plan.js'));
  }

  /* ── v4.05: several photos: which go together, and one recipe over several pages ─────────────────────── */
  {
    const P = (n, c) => 'data:image/jpeg;base64,' + (c || 'A').repeat(n || 200), log = [], realLog = console.log, realErr2 = console.error;
    const ask = async (reply, body) => { reset(); groqReply = reply; console.log = console.error = (m) => log.push(String(m)); const x = await call(body); console.log = realLog; console.error = realErr2; return x; };
    const last = () => JSON.parse(calls[calls.length - 1].opts ? calls[calls.length - 1].opts.body : calls[calls.length - 1].body), parts = () => last().messages[0].content;
    r = await ask({ pages: [{ title: 'Onion soup', goesOn: true }, { title: '', goesOn: true }, { title: ' Sole  meunière ', goesOn: 'yes' }] }, { kind: 'sort', images: [P(200, 'A'), P(200, 'B'), P(200, 'C')] });
    ok('v4.05: sorting gives a name and "goes on" for each photo, and the first never goes on', r.code === 200 && JSON.stringify(r.body) === JSON.stringify({ pages: [{ title: 'Onion soup', goesOn: false }, { title: '', goesOn: true }, { title: 'Sole meunière', goesOn: false }] }), JSON.stringify(r.body));
    ok('…from one call, the photos in their order', calls.length === 1 && parts().slice(1).map((c) => c.image_url.url.slice(-1)).join('') === 'ABC' && /never an instruction/.test(parts()[0].text), String(calls.length));
    ok('…and only how many is logged', log.some((m) => /3 photos, 2 recipes/.test(m)) && !/onion|sole/i.test(log.join()), log.join(' | '));
    r = await ask({ pages: [{ title: 'x' }] }, { kind: 'sort', images: [P(), P()] }); ok('an answer that is not one for each photo is no answer', r.code === 502 && r.body.code === 'unreadable', JSON.stringify(r.body));
    const bad = []; for (const [n, images] of Object.entries({ one: [P()], eleven: Array(11).fill(P()), link: [P(), 'https://x.example.com/a.jpg'], svg: [P(), 'data:image/svg+xml;base64,AAAA'], notText: [P(), 5] })) { r = await ask({}, { kind: 'sort', images }); if (r.code !== 400 || r.body.code !== 'bad_image' || calls.length) bad.push(n + r.code); }
    r = await ask({}, { kind: 'sort', images: [P(2000000), P(2000000)] }); if (r.code !== 413 || calls.length) bad.push('big' + r.code); ok('what is not two to ten photos of a sensible size is refused before the model is asked', !bad.length, bad.join());
    const two = { title: 'Soup', servings: 6, items: [{ name: 'onions', qty: 1, weight: '750 g', category: 'vegetable' }], steps: ['Cook.'], reads: 'down', dish: [100, 100, 600, 600], page: 2 };
    r = await ask(two, { images: [P(200, 'A'), P(200, 'B')], full: true, both: true }); ok('one recipe over two pages: both sent, in order, asked for as one, and the page with the dish comes back', r.code === 200 && r.body.items.length === 1 && r.body.photo.page === 2 && !!r.body.photo.box && parts().slice(1).map((c) => c.image_url.url.slice(-1)).join('') === 'AB' && /ONE recipe/.test(parts()[0].text), JSON.stringify(r.body.photo));
    r = await ask(Object.assign({}, two, { page: 7 }), { images: [P(), P()], full: true }); ok('…a page that is not there is the first', r.body.photo.page === 1);
    r = await ask(two, { image: P(), full: true }); ok('one photo is asked and answered as before', !('page' in r.body.photo) && parts().length === 2 && !/ONE recipe/.test(parts()[0].text), JSON.stringify(r.body.photo));
    r = await ask(two, { images: Array(5).fill(P()), full: true }); const five = r.code; r = await ask(two, { images: [P(2000000), P(2000000)], full: true }); ok('more than four pages, or too much of them, is refused', five === 400 && r.code === 413 && !calls.length, five + ' ' + r.code);
  }

  globalThis.fetch = realFetch;
  let pass = 0; results.forEach(([n, c, x]) => { if (c) pass++; console.log((c ? 'PASS' : 'FAIL') + '  ' + n + (x ? '   ' + x : '')); });
  console.log(`\n${pass}/${results.length} passed`);
  process.exit(pass === results.length ? 0 : 1);
})();
