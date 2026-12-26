/* api/voice.js — a Node test, not a browser one: `node .claude/tests/api-voice.js`. No server, no network, no real code word: the
   endpoint's hash is replaced by a test one through its two variables.

   WHY THIS EXISTS: the recording test (O, 26 December 2026) sends a person's voice to Groq. It is for one phone only.

   WHAT THESE CHECKS HAVE TO PROVE:
   - no answer without a real sign-in, whatever API_AUTH says, nor with a wrong code or none, and nothing is sent to Groq then; the
     code is checked on the call that carries the sound too, not only when the test is opened;
   - the sound goes to Groq's speech-to-text whole, under a name whose ending says what it is, with the language and the turbo model;
   - what comes back is the text, the length and how likely it is that nobody spoke, and nothing else Groq said;
   - each failure has its name (quota, busy, model, bad_audio, upstream, not_configured, too_large);
   - no log line and no answer holds the code, the key, the sound or a word of what was said, also when Groq's error repeats it. */
const crypto = require('crypto');
const SALT = 'test-salt', CODE = 'alpha bravo charlie delta';
Object.assign(process.env, { GROQ_API_KEY:'test-key', VOICE_TRIAL_SALT:SALT, API_AUTH:'log', APP_CHECK:'off', QUOTA_STORE:'off', SERVER_REPORTS:'off',
  VOICE_TRIAL_HASH: crypto.scryptSync(CODE, SALT, 32, { N:32768, r:8, p:1, maxmem:64*1024*1024 }).toString('hex') });
const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength:2048 });
const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
const token = uid => { const now = Math.floor(Date.now()/1000), h = b64({ alg:'RS256', kid:'k1' }) + '.' + b64({ aud:'grocery-list-88109', iss:'https://securetoken.google.com/grocery-list-88109', exp:now+3600, iat:now-5, sub:uid });
  return h + '.' + crypto.createSign('RSA-SHA256').update(h).sign(privateKey).toString('base64url'); };
const handler = require('../../api/voice.js');

const results = []; const ok = (n, c, x) => results.push([n, !!c, x === undefined ? '' : String(x)]);
const logs = []; console.error = (...a) => logs.push(a.join(' ')); const say = console.log; console.log = (...a) => logs.push(a.join(' '));
let sent = [], status = 200, reply = null, errBody = '{}', down = false;
globalThis.fetch = async (url, opts) => { url = String(url);
  if (url.includes('googleapis.com/robot')) return new Response(JSON.stringify({ k1: publicKey.export({ type:'spki', format:'pem' }) }), { status:200, headers:{ 'cache-control':'max-age=3600' } });
  sent.push({ url, opts }); if (down) throw new Error('net');
  return new Response(status === 200 ? JSON.stringify(reply) : errBody, { status }); };
const call = async (body, o) => { o = o || {}; const res = { code:0, body:null, status(c){ this.code = c; return this; }, json(b){ this.body = b; return this; } };
  await handler({ method:o.method || 'POST', headers:o.anon ? {} : { authorization:'Bearer ' + token(o.uid || 'u1') }, body }, res); return res; };
const RAW = Buffer.from('SOUNDSOUNDSOUND'.repeat(40)), AUDIO = 'data:audio/mp4;base64,' + RAW.toString('base64');
const HEARD = 'Two litres of milk, six eggs and a brown onion.';

(async () => {
  try {
    let r = await call({}, { method:'GET' }); ok('only POST', r.code === 405, r.code);
    r = await call({ code:CODE, audio:AUDIO }, { anon:true }); ok('no sign-in, no answer, even when the guard only logs', r.code === 401 && r.body.code === 'signin' && !sent.length, JSON.stringify(r.body));
    r = await call({ audio:AUDIO }); ok('no code: refused, nothing sent on', r.code === 403 && r.body.code === 'trial' && !sent.length, JSON.stringify(r.body));
    r = await call({ code:'alpha bravo charlie echo', audio:AUDIO }); ok('a wrong code: the same', r.code === 403 && r.body.code === 'trial' && !sent.length, JSON.stringify(r.body));
    r = await call({ code:'  Alpha  bravo-Charlie delta ', check:true }); ok('the right one is known however the keyboard wrote it, and the check sends nothing', r.code === 200 && r.body.ok === true && !sent.length, JSON.stringify(r.body));
    r = await call({ code:'alpha', audio:AUDIO }); ok('…and a wrong one is still refused after it', r.code === 403 && !sent.length, r.code);

    reply = { text:' ' + HEARD + ' ', duration:4.23, language:'english', x_groq:{ id:'req_1' }, segments:[{ no_speech_prob:0.02 }, { no_speech_prob:0.4 }] };
    r = await call({ code:CODE, audio:AUDIO, lang:'en' });
    const f = sent[0] && sent[0].opts.body, file = f && f.get('file');
    ok('the sound goes to Groq whole, named for what it is', sent.length === 1 && sent[0].url === 'https://api.groq.com/openai/v1/audio/transcriptions' && file.name === 'recording.m4a' && Buffer.from(await file.arrayBuffer()).equals(RAW) && sent[0].opts.headers.authorization === 'Bearer test-key', file && file.name);
    ok('…with the turbo model and the language', f.get('model') === 'whisper-large-v3-turbo' && f.get('language') === 'en', f.get('model'));
    ok('only the text, its length, the doubt and the time come back', r.code === 200 && r.body.text === HEARD && r.body.secs === 4.2 && r.body.noSpeech === 0.02 && JSON.stringify(Object.keys(r.body).sort()) === '["ms","noSpeech","secs","text"]', JSON.stringify(r.body));
    sent = []; r = await call({ code:CODE, audio:AUDIO.replace('audio/mp4', 'audio/webm;codecs=opus'), lang:'xx' });
    ok('a webm sound is named so, and an unknown language is left to Groq', sent[0].opts.body.get('file').name === 'recording.webm' && !sent[0].opts.body.has('language'), r.code);

    sent = []; for (const [a, st, c] of [[undefined, 400, 'missing'], ['data:image/png;base64,AAAA', 400, 'bad_audio'], ['data:audio/mp4;base64,', 400, 'bad_audio'], ['data:audio/mp4;base64,' + 'A'.repeat(2000001), 413, 'too_large']]) {
      r = await call({ code:CODE, audio:a }); ok(`a bad recording is "${c}" and is not sent on`, r.code === st && r.body.code === c && !sent.length, JSON.stringify(r.body)); }
    for (const [st, body, c] of [[429, 'rate limit', 'quota'], [503, 'over capacity', 'busy'], [404, 'The model `x` does not exist', 'model'], [400, 'could not process file: ' + HEARD, 'bad_audio'], [401, 'invalid key test-key', 'upstream']]) {
      status = st; errBody = body; r = await call({ code:CODE, audio:AUDIO }); ok(`Groq's ${st} is "${c}"`, r.code === 502 && r.body.code === c && !JSON.stringify(r.body).includes('milk'), JSON.stringify(r.body)); }
    status = 200; down = true; r = await call({ code:CODE, audio:AUDIO }); ok('Groq not answering is "upstream"', r.code === 502 && r.body.code === 'upstream', JSON.stringify(r.body)); down = false;
    delete process.env.GROQ_API_KEY; r = await call({ code:CODE, check:true }); ok('no key is said when the test is opened', r.code === 500 && r.body.code === 'not_configured', JSON.stringify(r.body)); process.env.GROQ_API_KEY = 'test-key';
    let last; for (let i = 0; i < 101; i++) last = await call({ code:CODE, check:true }, { uid:'u9' }); ok('a hundred calls a day for a phone, then "quota"', last.code === 429 && last.body.code === 'quota', JSON.stringify(last.body));
    const all = logs.join('\n');
    ok('no log line holds the code, the key, the sound or a word of it', /\[voice\] ok, \d+ bytes m4a/.test(all) && !/bravo|test-key|milk|onion|SOUND|U09VTk/i.test(all), all.slice(0, 200));
  } catch (e) { ok('suite ran to the end', false, String(e && e.stack).slice(0, 400)); }
  results.forEach(([n, p, x]) => say(`${p ? 'PASS' : 'FAIL'}  ${n}${x && !p ? '   ' + x : ''}`));
  say(`\n${results.filter(r => r[1]).length}/${results.length} passed`);
  process.exit(results.every(r => r[1]) ? 0 : 1);
})();
