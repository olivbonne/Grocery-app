/* api/voice.js — a Node test, not a browser one: `node .claude/tests/api-voice.js`. No server, no network.

   WHY THIS EXISTS: Talk's record button (O, 27 December 2026) sends a person's voice to Google, with the key Smart add uses.

   WHAT THESE CHECKS HAVE TO PROVE:
   - no answer without a real sign-in, whatever API_AUTH says, and nothing is sent to Google then;
   - the daily count is Smart add's (the published rules know no other name), a recording stops at 150 of it, and Smart add's own limit is as it was;
   - the sound goes to Gemini whole, as an input_audio part that says what kind it is, with Smart add's model and address, and a word on the language;
   - a busy Google is tried again, twice at most, and a refusal that would be the same again is not;
   - what comes back is the text and the time, and nothing else Google said; silence is an empty text, not an error;
   - each failure has its name (quota, busy, model, key, refused, bad_audio, unreadable, upstream, not_configured, too_large);
   - no log line and no answer holds the key, the sound or a word of what was said, also when Google's error repeats it. */
const crypto = require('crypto');
Object.assign(process.env, { GEMINI_API_KEY:'test-key', API_AUTH:'log', APP_CHECK:'off', QUOTA_STORE:'', SERVER_REPORTS:'off', VOICE_WAITS:'5,10' });
const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength:2048 });
const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const token = uid => { const now = Math.floor(Date.now()/1000), h = b64({ alg:'RS256', kid:'k1' }) + '.' + b64({ aud:'grocery-list-88109', iss:'https://securetoken.google.com/grocery-list-88109', exp:now+3600, iat:now-5, sub:uid });
  return h + '.' + crypto.createSign('RSA-SHA256').update(h).sign(privateKey).toString('base64url'); };
const handler = require('../../api/voice.js');

const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const logs = []; console.error = (...a) => logs.push(a.join(' ')); const say = console.log; console.log = (...a) => logs.push(a.join(' '));
let counts = {}, wrote = [], queue = [];
let sent = [], status = 200, reply = null, errBody = '{}', down = false;
globalThis.fetch = async (url, opts) => { url = String(url);
  if (url.includes('www.googleapis.com/robot')) return new Response(JSON.stringify({ k1: publicKey.export({ type:'spki', format:'pem' }) }), { status:200, headers:{ 'cache-control':'max-age=3600' } });
  if (url.includes('firestore.googleapis.com')) { const w = JSON.parse(opts.body).writes[0], k = w.updateTransforms[0].fieldPath, id = w.update.name.split('/quota/')[1] + k; wrote.push(k); counts[id] = (counts[id] || 0) + 1;
    return new Response(JSON.stringify({ writeResults:[{ transformResults:[{ integerValue:String(counts[id]) }] }] }), { status:200 }); }
  sent.push({ url, opts }); if (queue.length) { const s = queue.shift(); return new Response(s === 200 ? JSON.stringify(reply) : errBody, { status:s }); } if (down) throw new Error('net');
  return new Response(status === 200 ? JSON.stringify(reply) : errBody, { status }); };
const call = async (body, o) => { o = o || {}; const res = { code:0, body:null, status(c){ this.code = c; return this; }, json(b){ this.body = b; return this; } };
  await handler({ method:o.method || 'POST', headers:o.anon ? {} : { authorization:'Bearer ' + token(o.uid || 'u1') }, body }, res); return res; };
const RAW = Buffer.from('SOUNDSOUNDSOUND'.repeat(40)), AUDIO = 'data:audio/wav;base64,' + RAW.toString('base64');
const HEARD = 'Two litres of milk, six eggs and a brown onion.';

(async () => {
  try {
    let r = await call({}, { method:'GET' }); ok('only POST', r.code === 405, r.code);
    r = await call({ audio:AUDIO }, { anon:true }); ok('no sign-in, no answer, even when the guard only logs', r.code === 401 && r.body.code === 'signin' && !sent.length, JSON.stringify(r.body));
    const says = x => ({ id:'x', usage:{ total_tokens:9 }, choices:[{ message:{ role:'assistant', content: typeof x === 'string' ? x : JSON.stringify(x) } }] });
    reply = says({ text:' ' + HEARD + ' ', mood:'cheerful' });
    r = await call({ audio:AUDIO, lang:'en' });
    const p = sent[0] && JSON.parse(sent[0].opts.body), part = p && p.messages[0].content.find(x => x.type === 'input_audio'), ask = p && p.messages[0].content.find(x => x.type === 'text').text;
    ok('the sound goes to Google whole, named for what it is, at the address Smart add uses', sent.length === 1 && sent[0].url === 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions' && part.input_audio.format === 'wav' && Buffer.from(part.input_audio.data, 'base64').equals(RAW) && sent[0].opts.headers.authorization === 'Bearer test-key', part && part.input_audio.format);
    ok("…with Smart add's model and the language", p.model === 'gemini-3.5-flash-lite' && /in English/.test(ask) && /word for word/.test(ask) && p.response_format.type === 'json_object', p.model);
    ok('only the text and the time come back', r.code === 200 && r.body.text === HEARD && JSON.stringify(Object.keys(r.body).sort()) === '["ms","text"]', JSON.stringify(r.body));
    sent = []; r = await call({ audio:AUDIO.replace('audio/wav', 'audio/mp4;codecs=mp4a.40.2'), lang:'xx' }); const p2 = JSON.parse(sent[0].opts.body);
    ok('a sound the phone could not convert goes as it is, and an unknown language is not named', p2.messages[0].content[1].input_audio.format === 'm4a' && !/in English|in French/.test(p2.messages[0].content[0].text), r.code);
    reply = says('```json\n{"text":""}\n```'); r = await call({ audio:AUDIO }); ok('silence is an empty text', r.code === 200 && r.body.text === '', JSON.stringify(r.body));
    for (const bad of [says('Sure! ' + HEARD), says({ words:HEARD }), {}]) { reply = bad; r = await call({ audio:AUDIO }); ok('an answer of another shape is "unreadable"', r.code === 502 && r.body.code === 'unreadable' && !JSON.stringify(r.body).includes('milk'), JSON.stringify(r.body)); }

    sent = []; for (const [a, st, c] of [[undefined, 400, 'missing'], ['data:image/png;base64,AAAA', 400, 'bad_audio'], ['data:audio/mp4;base64,', 400, 'bad_audio'], ['data:audio/mp4;base64,' + 'A'.repeat(2000001), 413, 'too_large']]) {
      r = await call({ audio:a }); ok(`a bad recording is "${c}" and is not sent on`, r.code === st && r.body.code === c && !sent.length, JSON.stringify(r.body)); }
    for (const [st, body, c] of [[429, 'RESOURCE_EXHAUSTED', 'quota'], [503, 'UNAVAILABLE', 'busy'], [404, 'models/x is not found', 'model'], [400, 'could not open: ' + HEARD, 'bad_audio'], [400, 'API key not valid test-key', 'key'], [403, 'PERMISSION_DENIED', 'refused'], [418, 'x', 'upstream']]) {
      status = st; errBody = body; r = await call({ audio:AUDIO }); ok(`Google's ${st} is "${c}"`, r.code === 502 && r.body.code === c && !JSON.stringify(r.body).includes('milk'), JSON.stringify(r.body)); }
    status = 200; down = true; r = await call({ audio:AUDIO }); ok('Google not answering is "upstream"', r.code === 502 && r.body.code === 'upstream', JSON.stringify(r.body)); down = false;
    delete process.env.GEMINI_API_KEY; r = await call({ audio:AUDIO }); ok('no key on the server is "not_configured"', r.code === 500 && r.body.code === 'not_configured', JSON.stringify(r.body)); process.env.GEMINI_API_KEY = 'test-key';
    /* a busy moment: O's second recording met a 503 between two that worked */
    status = 200; errBody = 'UNAVAILABLE'; reply = says({ text:HEARD });
    for (const [q, n, good] of [[[503], 2, true], [[503, 429], 3, true], [[503, 500, 503], 3, false], [[400], 1, false], [[403], 1, false]]) { queue = q.slice(); sent = []; r = await call({ audio:AUDIO });
      ok(`Google answering ${q.join(', ')}: ${n} ${n > 1 ? 'tries' : 'try'}, ${good ? 'and the words' : 'then its name'}`, sent.length === n && (good ? r.body.text === HEARD : r.code === 502 && !!r.body.code), JSON.stringify([sent.length, r.body])); queue = []; }
    wrote = []; const { guard } = require('../../lib/guard.js'), asParse = uid => guard({ headers:{ authorization:'Bearer ' + token(uid) } }, 'parse'); let last;
    for (let i = 0; i < 100; i++) await asParse('u9'); for (let i = 0; i < 50; i++) last = await call({ audio:AUDIO }, { uid:'u9' });
    ok("a recording adds to Smart add's count, the one name the rules know", last.code === 200 && wrote.length === 150 && wrote.every(k => k === 'parse'), JSON.stringify([last.code, wrote.length, [...new Set(wrote)]]));
    sent = []; last = await call({ audio:AUDIO }, { uid:'u9' }); ok('past 150 of it a recording is refused and not sent on, and typing goes on', last.code === 429 && last.body.code === 'quota' && !sent.length && !(await asParse('u9')).block, JSON.stringify(last.body));
    ok("…and another phone's count is its own", (await call({ audio:AUDIO }, { uid:'u8' })).code === 200);
    const all = logs.join('\n');
    ok('no log line holds the key, the sound or a word of it', /\[voice\] ok, \d+ bytes wav/.test(all) && !/test-key|milk|onion|SOUND|U09VTk/i.test(all), all.slice(0, 200));
  } catch (e) { ok('suite ran to the end', false, String(e && e.stack).slice(0, 400)); }
  results.forEach(([n, p, x]) => say(`${p ? 'PASS' : 'FAIL'}  ${n}${x && !p ? '   ' + x : ''}`));
  say(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
