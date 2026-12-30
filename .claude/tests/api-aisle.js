/* api/aisle.js — a Node test, not a browser one. Run it with `node .claude/tests/api-aisle.js`; it needs no server and no
   network, because the one call the endpoint makes outward is stubbed.

   WHY THIS EXISTS: v2.28 sends a photo of an aisle sign to a vision model and hands back the aisle's number and what the
   sign lists, so a household can map a shop by walking it once. The reply is untrusted and the photo is the household's.

   WHAT THESE CHECKS HAVE TO PROVE:
   - only POST, only a data:image photo, size-capped; a missing key says so;
   - the photo goes to the VISION model, in the multimodal shape;
   - the reply is coerced: the aisle is a short code ("5", "12B") or "", and the items are short plain lower-case words,
     at most twelve; anything else the model says is dropped, and nothing but { aisle, items } leaves;
   - (v4.12) a side of the shop's aisle guide comes back as { guide:[[product, aisle], …] }: "" where a number could not be read, at most 250 rows;
   - a photo that is not a sign comes back as { aisle:"", items:[] }, not an error;
   - upstream failures are named the way the other endpoints name them (busy, quota, model, vision_model, unreadable);
   - no log line, on success or failure, contains the image or any of the reply's text. */
process.env.GROQ_API_KEY = 'test-key';
process.env.GROQ_VISION_MODEL = 'test-vision-model';
process.env.GROQ_MODEL = 'test-text-model';
const handler = require('../../api/aisle.js');

const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
function mkRes() { const r = { code: 0, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; return r; }
const call = async (body, method) => { const res = mkRes(); await handler({ method: method || 'POST', body }, res); return res; };

let calls = [], reply = null, status = 200, errBody = '{}';
globalThis.fetch = async (url, opts) => {
  calls.push({ url: String(url), opts });
  if (status !== 200) return new Response(errBody, { status });
  const content = typeof reply === 'string' ? reply : JSON.stringify(reply);
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200, headers: { 'content-type': 'application/json' } });
};
const logs = []; console.error = (...a) => { logs.push(a.join(' ')); };

const IMG = 'data:image/jpeg;base64,' + 'A'.repeat(400);

(async () => {
  try {
    let r = await call({}, 'GET');
    ok('only POST', r.code === 405, r.code);
    r = await call({});
    ok('no photo is "missing"', r.code === 400 && r.body.code === 'missing', JSON.stringify(r.body));
    r = await call({ image: 'https://example.com/sign.jpg' });
    ok('only a data:image photo', r.code === 400 && r.body.code === 'bad_image', JSON.stringify(r.body));
    r = await call({ image: 'data:image/jpeg;base64,' + 'A'.repeat(3600000) });
    ok('a photo over the cap is "too_large"', r.code === 413 && r.body.code === 'too_large', JSON.stringify(r.body));

    calls = []; status = 200;
    reply = { aisle: 'Aisle 12b', items: ['Pasta', 'RICE!!', 'sauces & condiments', '', 42, 'x'.repeat(90), 'a','b','c','d','e','f','g','h','i','j'], note: 'store opens 7am', promo: '$2 off' };
    r = await call({ image: IMG });
    const sent = calls[0] && JSON.parse(calls[0].opts.body);
    ok('the photo goes to the vision model, as an image part', sent && sent.model === 'test-vision-model' && sent.messages[0].content.some(p => p.type === 'image_url' && p.image_url.url === IMG), sent && sent.model);
    ok('the aisle comes back as its short code', r.code === 200 && r.body.aisle === '12B', JSON.stringify(r.body));
    ok('…the items as short plain lower-case words, at most twelve', r.body.items.length === 12 && r.body.items[0] === 'pasta' && r.body.items[1] === 'rice' && r.body.items[2] === 'sauces & condiments' && r.body.items.every(x => typeof x === 'string' && x.length <= 40 && x === x.toLowerCase()), JSON.stringify(r.body.items));
    ok('…and nothing else the model said leaves', JSON.stringify(Object.keys(r.body).sort()) === '["aisle","items"]', JSON.stringify(Object.keys(r.body)));

    reply = { aisle: '', items: [] };
    r = await call({ image: IMG });
    ok('a photo that is not a sign is { aisle:"", items:[] }, not an error', r.code === 200 && r.body.aisle === '' && r.body.items.length === 0, JSON.stringify(r.body));
    reply = { aisle: 'Frozen foods section near the back', items: ['ice cream'] };
    r = await call({ image: IMG });
    ok('a long "aisle" that is not a code becomes ""', r.code === 200 && r.body.aisle === '', JSON.stringify(r.body));
    /* v4.12: one side of an aisle guide */
    const row = (n, a) => [n, a], G = [row('Air freshener', '9'), row('Biscuits - Savoury', 3), row('Lemon juice', ''), row('Hosiery, Underwear & So…', 'Aisle 8'), row('Pasta', '12b'), row('Salt & Pepper', 'near the front'), { product: 'Soup', aisle: '5' }, row('Zz', '1'), row('A', ''), row(7, 7), 'junk', row('pasta', '4'), row('Lemon Juice', '6'), row('<b>Tea</b>', '2')];
    calls = []; reply = { guide: G, note: 'opens 7am' }; r = await call({ image: IMG });
    const at = n => (r.body.guide || []).find(x => x[0] === n);
    ok('a guide comes back as its rows, and nothing else', r.code === 200 && JSON.stringify(Object.keys(r.body).sort()) === '["aisle","guide","items"]' && r.body.aisle === '' && r.body.items.length === 0 && r.body.guide.every(x => x.length === 2 && x.every(y => typeof y === 'string')), JSON.stringify(r.body));
    ok('…each aisle its short code', at('Air freshener')[1] === '9' && at('Biscuits - Savoury')[1] === '3' && at('Pasta')[1] === '12B' && at('Soup')[1] === '5' && at('Hosiery Underwear & So')[1] === '8', JSON.stringify(r.body.guide));
    ok('…"" for one that is not a number, never a guess', at('Salt & Pepper')[1] === '', JSON.stringify(at('Salt & Pepper')));
    ok('…a product once, with the number that could be read', r.body.guide.filter(x => /^pasta$/i.test(x[0])).length === 1 && at('Lemon juice')[1] === '6' && !at('Lemon Juice'), JSON.stringify(r.body.guide));
    ok('…letters, junk and tags dropped', !r.body.guide.some(x => /[<>]/.test(x[0]) || x[0] === 'A' || /^\d/.test(x[0])), JSON.stringify(r.body.guide));
    ok('the photo is asked about once, for a sign and a guide alike', calls.length === 1 && /AISLE GUIDE/.test(calls[0].opts.body) && /Never work a number out/.test(calls[0].opts.body), calls.length);
    reply = { guide: Array.from({ length: 390 }, (_, i) => ['Product ' + String.fromCharCode(97 + i % 26) + 'x' + i, String(i % 12 + 1)]) }; r = await call({ image: IMG });
    ok('at most 250 rows', r.body.guide.length === 250, r.body.guide.length);
    reply = { guide: [['Tea', '2'], ['Soup', '5']] }; r = await call({ image: IMG });
    ok('two rows are no guide: neither a sign nor a guide', r.code === 200 && !r.body.guide && r.body.items.length === 0, JSON.stringify(r.body));
    reply = 'not json at all';
    r = await call({ image: IMG });
    ok('an unreadable reply is "unreadable"', r.code === 502 && r.body.code === 'unreadable', JSON.stringify(r.body));

    for (const [st, body, code] of [[503, 'UNAVAILABLE high demand', 'busy'], [429, 'rate limit', 'quota'], [404, 'model_not_found', 'vision_model'], [400, 'bad', 'vision_model']]) {
      status = st; errBody = body; r = await call({ image: IMG });
      ok(`an upstream ${st} is named "${code}"`, r.code === 502 && r.body.code === code, JSON.stringify(r.body));
    }
    status = 200;
    delete process.env.GROQ_API_KEY;
    r = await call({ image: IMG });
    ok('no key is "not_configured"', r.code === 500 && r.body.code === 'not_configured', JSON.stringify(r.body));

    const all = logs.join('\n');
    ok('no log line holds the photo or the reply\'s words', !all.includes('AAAA') && !/pasta|sauces|ice cream|opens 7am|freshener|hosiery|not json/i.test(all), all.slice(0, 300));
  } catch (e) { ok('suite ran to the end', false, e.message.slice(0, 300)); }
  results.forEach(([n, p, x]) => console.log(`${p ? 'PASS' : 'FAIL'}  ${n}${x ? '   ' + x : ''}`));
  console.log(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
