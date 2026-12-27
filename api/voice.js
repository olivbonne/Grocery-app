// api/voice.js — Vercel Node serverless function (CommonJS). Talk's record button (O, 27 December 2026: "Yeah, let's do that").
//
// Turns a short recording into text with Google's Gemini, the key and the model Smart add uses. A trial on O's iPhone came first (v3.85 to v3.93).
// The household's choice of v2.64 ("won't send their voice to an AI") stands until a person turns recording on, on their own phone, on a sheet
// that says where the voice goes (js/talkrec.js). A phone that has not done so never calls this.
//
// Contract:  POST /api/voice  { audio, lang? }  ->  { text, ms }
//            audio: a data: URL, about 30 seconds at most: wav, the kind Google's page shows (the phone converts it), or what it recorded; lang: "en" or "fr"
//            errors are { error, code }: method, signin, appcheck, bad_body, missing, bad_audio, too_large, not_configured,
//            quota, busy, model, key (Google does not accept it), refused (a 403), upstream, unreadable, timeout, unexpected.
//
// WHO: a signed-in phone, whatever API_AUTH says, that passes App Check where it is required, and only so many times a day (lib/guard.js: the count
// is Smart add's own, because a counter of its own would need new database rules).
//
// A BUSY GOOGLE is waited out as Smart add does (api/parse.js): O's second recording met a 503 between two that worked, 28 seconds apart.
//
// The recording is passed on and dropped: never stored, never logged, nor is a word of what was heard. The log has sizes and times.

const { guard, cors } = require('../lib/guard.js');
const { reportFailure } = require('../lib/report');
const URL_AI = 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions';   // the address Smart add uses
const MAX_AUDIO_CHARS = 2000000;   // about 1.5 MB: 30 seconds of wav at 16 kHz is 1.3 million characters; Vercel's own limit is 4.5 MB
const BUDGET_MS = 25000;           // every try and wait together
const WAITS = process.env.VOICE_WAITS ? process.env.VOICE_WAITS.split(',').map(Number) : [700, 2200];   // between tries; the variable is for the test
const ASK = (lang) => [
  'Write down word for word what the person says in this recording' + (lang === 'fr' ? ', in French' : lang === 'en' ? ', in English' : '') + '. It is usually a few groceries.',
  'Respond with a JSON object of exactly this shape: {"text": string}. Do not answer the person, add nothing, and never guess: if nobody speaks, return {"text":""}.',
].join('\n');
const EXT = { mp4: 'm4a', 'x-m4a': 'm4a', m4a: 'm4a', webm: 'webm', ogg: 'ogg', wav: 'wav', 'x-wav': 'wav' };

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
    const key = process.env.GEMINI_API_KEY;
    if (!key) return fail(res, 500, 'not_configured', 'Server not configured');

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
      for (let i = 0; ; i++) {
        r = await fetch(URL_AI, { method: 'POST', signal: ctl.signal, headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: JSON.stringify(payload) });
        if (r.ok) { data = await r.json(); break; }
        detail = await r.text().catch(() => '');
        if (!(r.status === 503 || r.status === 500 || r.status === 429) || i >= WAITS.length || Date.now() - t0 + WAITS[i] > BUDGET_MS - 1500) break;
        console.error('[voice] gemini ' + r.status + ', try ' + (i + 1));
        await new Promise((s) => setTimeout(s, WAITS[i]));
      }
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
