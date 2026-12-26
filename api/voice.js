// api/voice.js — Vercel Node serverless function (CommonJS). The recording test (O, 26 December 2026: "it'd be good to do a test").
//
// Turns a short recording into text with Groq's speech-to-text, for one question: can the app, opened from an iPhone's Home Screen,
// record by itself? A trial, not a feature: only a phone that was given the private code gets an answer. The household's choice of
// v2.64 stands for everyone else: nobody's voice is recorded or sent. To end the trial, delete this file, js/rectry.js and
// their few lines in js/app.js, sw.js and privacy.html.
//
// Contract:  POST /api/voice  { code, check:true }            ->  { ok:true }            is this the right code?
//            POST /api/voice  { code, audio, lang? }          ->  { text, secs, noSpeech, ms }
//            audio: a data: URL (mp4, webm, ogg or wav), about 30 seconds at most; lang: "en" or "fr"
//            errors are { error, code }: method, signin, trial (wrong code), bad_body, missing, bad_audio, too_large, not_configured,
//            quota, busy, model, upstream, timeout, unexpected.
//
// WHO: the app cannot tell the owner's account from another (accounts are anonymous unless an email is added, and the repo is public, so
// no account id or email is written here). So the smallest safe way is a private code: only its scrypt hash is here, and it is checked on
// the server at every call, beside the phone's sign-in and App Check. A phone that is told the code can use the test too.
//
// The recording is passed on and dropped: never stored, never logged, nor is a word of what was heard. The log has sizes and times.

const crypto = require('crypto');
const { guard, cors } = require('../lib/guard.js');
const { reportFailure } = require('../lib/report');
const URL_GROQ = 'https://api.groq.com/openai/v1/audio/transcriptions';
const SALT = '72307e5123c1bdce1e02414e';
const HASH = '386123ceecbd19b7809d815627eb784573e3144cebc90efd4dd2adf730179e37';
const MAX_AUDIO_CHARS = 2000000;   // about 1.5 MB: 30 seconds is some 0.5 MB on an iPhone; Vercel's own limit is 4.5 MB
const BUDGET_MS = 25000;
const PER_DAY = 100;               // Groq's free allowance for a day, as its limits page had it in December 2026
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

    const key = process.env.GROQ_API_KEY;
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

    const form = new FormData();
    form.append('file', new Blob([bytes], { type: ext === 'm4a' ? 'audio/mp4' : 'audio/' + ext }), 'recording.' + ext);
    form.append('model', process.env.GROQ_SPEECH_MODEL || 'whisper-large-v3-turbo');
    form.append('response_format', 'verbose_json');   // it says how likely it is that nobody spoke: this model makes words up from silence
    form.append('temperature', '0');
    if (body.lang === 'en' || body.lang === 'fr') form.append('language', body.lang);

    const t0 = Date.now(), ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), BUDGET_MS);
    let r, data = null, detail = '';
    try {
      r = await fetch(URL_GROQ, { method: 'POST', signal: ctl.signal, headers: { authorization: 'Bearer ' + key }, body: form });
      if (r.ok) data = await r.json(); else detail = await r.text().catch(() => '');
    } catch (e) {
      const late = ctl.signal.aborted;
      console.error('[voice] groq ' + (late ? 'timed out' : 'no answer') + ', ' + bytes.length + ' bytes ' + ext);
      return fail(res, 502, late ? 'timeout' : 'upstream', 'No answer');
    } finally { clearTimeout(timer); }
    const ms = Date.now() - t0;
    if (!r.ok) {
      const code = r.status === 429 ? 'quota' : (r.status === 503 || r.status === 500) ? 'busy' : /model/i.test(detail) && (r.status === 404 || r.status === 400) ? 'model' : r.status === 400 ? 'bad_audio' : 'upstream';
      console.error('[voice] groq ' + r.status + ' ' + code + ', ' + bytes.length + ' bytes ' + ext);   // never its text: it could repeat what was said
      return fail(res, 502, code, 'Groq refused it');
    }
    if (!data || typeof data.text !== 'string') return fail(res, 502, 'upstream', 'No text');
    const segs = Array.isArray(data.segments) ? data.segments : [];
    const ns = segs.map((s) => +(s && s.no_speech_prob)).filter(Number.isFinite);
    const text = data.text.trim().slice(0, 1000);
    console.log('[voice] ok, ' + bytes.length + ' bytes ' + ext + ', ' + ms + ' ms, ' + text.length + ' characters');
    res.status(200).json({ text, secs: Number.isFinite(+data.duration) ? Math.round(+data.duration * 10) / 10 : 0, noSpeech: ns.length ? Math.round(Math.min(...ns) * 100) / 100 : null, ms });
  } catch (e) {
    console.error('[voice] unexpected ' + String(e && e.name));
    return fail(res, 500, 'unexpected', 'Something went wrong');
  }
};
