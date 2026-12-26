// api/voice.js — Vercel Node serverless function (CommonJS). The recording test (O, 26 December 2026: "it'd be good to do a test").
//
// Turns a short recording into text with Google's Gemini, the key and the model Smart add uses, for one question: can the app, opened from an iPhone's Home Screen,
// record by itself? A trial, not a feature: only a phone that was given the private code gets an answer. The household's choice of
// v2.64 stands for everyone else: nobody's voice is recorded or sent. To end the trial, delete this file, js/rectry.js and
// their few lines in js/app.js, sw.js and privacy.html.
//
// Contract:  POST /api/voice  { code, check:true }            ->  { ok:true }            is this the right code?
//            POST /api/voice  { code, audio, lang? }          ->  { text, ms }
//            audio: a data: URL, about 30 seconds at most: wav, the kind Google's page shows (the phone converts it), or what it recorded; lang: "en" or "fr"
//            errors are { error, code }: method, signin, trial (wrong code), bad_body, missing, bad_audio, too_large, not_configured,
//            quota, busy, model, key (Google does not accept it), refused (a 403), upstream, unreadable, timeout, unexpected.
//
// WHY GOOGLE: it was Groq for its first evening (v3.85). O's iPhone recorded three times out of three, and Groq answered 403 each time; O
// then chose the Google key (27 December 2026). Everything else the app reads already goes there.
//
// WHO: the app cannot tell the owner's account from another (accounts are anonymous unless an email is added, and the repo is public, so
// no account id or email is written here). So the smallest safe way is a private code: only its scrypt hash is here, and it is checked on
// the server at every call, beside the phone's sign-in and App Check. A phone that is told the code can use the test too.
//
// The recording is passed on and dropped: never stored, never logged, nor is a word of what was heard. The log has sizes and times.

const crypto = require('crypto');
const { guard, cors } = require('../lib/guard.js');
const { reportFailure } = require('../lib/report');
const URL_AI = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';   // the address Smart add uses
const SALT = '72307e5123c1bdce1e02414e';
const HASH = '386123ceecbd19b7809d815627eb784573e3144cebc90efd4dd2adf730179e37';
const MAX_AUDIO_CHARS = 2000000;   // about 1.5 MB: 30 seconds of wav at 16 kHz is 1.3 million characters; Vercel's own limit is 4.5 MB
const BUDGET_MS = 25000;
const PER_DAY = 100;               // a fifth of the free day's 500 that Smart add shares (docs/ai-setup.md)
const ASK = (lang) => [
  'Write down word for word what the person says in this recording' + (lang === 'fr' ? ', in French' : lang === 'en' ? ', in English' : '') + '. It is usually a few groceries.',
  'Respond with a JSON object of exactly this shape: {"text": string}. Do not answer the person, add nothing, and never guess: if nobody speaks, return {"text":""}.',
].join('\n');
const EXT = { mp4: 'm4a', 'x-m4a': 'm4a', m4a: 'm4a', webm: 'webm', ogg: 'ogg', wav: 'wav', 'x-wav': 'wav' };

let goodSha = '';   // the right code's fast hash, once this instance has seen it: scrypt is slow on purpose
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
function codeOk(raw) {
  const s = String(raw || '').toLowerCase().replace(/[^a-z]+/g, ' ').trim();
  if (!s || s.length > 60) return false;
  if (goodSha && sha(s) === goodSha) return true;
  const got = crypto.scryptSync(s, process.env.VOICE_TRIAL_SALT || SALT, 32, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  const want = Buffer.from(process.env.VOICE_TRIAL_HASH || HASH, 'hex');
  const ok = want.length === got.length && crypto.timingSafeEqual(got, want);
  if (ok) goodSha = sha(s);
  return ok;
}

/* lib/guard.js keeps its daily count in a database whose rules name each function; adding one means the owner publishing new rules,
   too much for a trial. This count lives in the instance's memory: a guard rail, not a lock. Wrong codes count too. */
const seen = new Map();
function overDay(uid) {
  const k = uid + '|' + new Date().toISOString().slice(0, 10);
  const n = (seen.get(k) || 0) + 1;
  if (seen.size > 1000) seen.clear();
  seen.set(k, n);
  return n > PER_DAY;
}

function fail(res, status, code, error) {
  res.status(status).json({ error: error || 'Failed', code });
  return reportFailure('voice', status, code);
}

module.exports = async (req, res) => {
  if (cors(req, res)) return;
  try {
    if (req.method !== 'POST') return fail(res, 405, 'method', 'Method not allowed');
    const gate = await guard(req, 'voice');
    if (gate.block) { res.status(gate.status).json({ error: gate.error, code: gate.code }); return; }
    if (!gate.uid) return fail(res, 401, 'signin', 'Sign-in needed');   // whatever API_AUTH says

    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { return fail(res, 400, 'bad_body', 'Invalid JSON body'); } }
    body = body || {};
    if (overDay(gate.uid)) return fail(res, 429, 'quota', 'Daily limit reached');
    if (!codeOk(body.code)) { console.log('[voice] wrong code'); return fail(res, 403, 'trial', 'Not the right code'); }

    const key = process.env.GEMINI_API_KEY;
    if (!key) return fail(res, 500, 'not_configured', 'Server not configured');
    if (body.check === true) { res.status(200).json({ ok: true }); return; }

    const audio = typeof body.audio === 'string' ? body.audio : '';
    if (!audio) return fail(res, 400, 'missing', 'Missing recording');
    if (audio.length > MAX_AUDIO_CHARS) return fail(res, 413, 'too_large', 'That recording is too long');
    const m = /^data:(?:audio|video)\/([a-z0-9-]+)(?:;[^,;]*)*;base64,/i.exec(audio.slice(0, 200));
    const ext = m && EXT[m[1].toLowerCase()];
    if (!ext) return fail(res, 400, 'bad_audio', 'Not a recording');
    const bytes = Buffer.from(audio.slice(m[0].length), 'base64');
    if (!bytes.length) return fail(res, 400, 'bad_audio', 'Empty recording');

    const payload = { model: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite', temperature: 0, max_tokens: 500, response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: [{ type: 'text', text: ASK(body.lang) }, { type: 'input_audio', input_audio: { data: bytes.toString('base64'), format: ext } }] }] };

    const t0 = Date.now(), ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), BUDGET_MS);
    let r, data = null, detail = '';
    try {
      r = await fetch(URL_AI, { method: 'POST', signal: ctl.signal, headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: JSON.stringify(payload) });
      if (r.ok) data = await r.json(); else detail = await r.text().catch(() => '');
    } catch (e) {
      const late = ctl.signal.aborted;
      console.error('[voice] gemini ' + (late ? 'timed out' : 'no answer') + ', ' + bytes.length + ' bytes ' + ext);
      return fail(res, 502, late ? 'timeout' : 'upstream', 'No answer');
    } finally { clearTimeout(timer); }
    const ms = Date.now() - t0;
    if (!r.ok) {
      const code = /API[ _]KEY/i.test(detail) || r.status === 401 ? 'key' : r.status === 403 ? 'refused' : r.status === 429 ? 'quota' : (r.status === 503 || r.status === 500) ? 'busy'
        : r.status === 404 ? 'model' : r.status === 400 ? 'bad_audio' : 'upstream';
      console.error('[voice] gemini ' + r.status + ' ' + code + ', ' + bytes.length + ' bytes ' + ext);   // never its text: it could repeat what was said
      return fail(res, 502, code, 'Google refused it');
    }
    const said = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    let out = null; try { out = JSON.parse(String(said).trim().replace(/^```(?:json)?/i, '').replace(/```$/, '')); } catch (e) {}
    if (!out || typeof out.text !== 'string') { console.error('[voice] gemini unreadable, reply length ' + String(said || '').length); return fail(res, 502, 'unreadable', 'No text'); }
    const text = out.text.trim().slice(0, 1000);
    console.log('[voice] ok, ' + bytes.length + ' bytes ' + ext + ', ' + ms + ' ms, ' + text.length + ' characters');
    res.status(200).json({ text, ms });
  } catch (e) {
    console.error('[voice] unexpected ' + String(e && e.name));
    return fail(res, 500, 'unexpected', 'Something went wrong');
  }
};
