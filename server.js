// Sketchpad server: serves index.html and stores tracks as plain files.
// Run with:  node server.js   then open http://localhost:4321
// Listens on this machine only. The one dependency, @anthropic-ai/sdk, is used only
// by the remix button; everything else works without it.
//
// Storage layout, one folder per track:
//   tracks/<slug>/meta.json                 {"name": "...", "tags": ["..."], "favorite": false}
//   tracks/<slug>/<timestamp>.js            one file per saved version
//   tracks/.trash/<slug>-<timestamp>/       deleted tracks, kept so they can be put back by hand
// Nothing derived is stored: each track's facts (tempo, key, ...) are read from its code on every request.
const http = require('http');
const { facts } = require('./facts');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT) || 4321;
const ROOT = __dirname;
const TRACKS = path.join(ROOT, 'tracks');
const VERSION_RE = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z$/;
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const cleanTags = (tags) => [...new Set((Array.isArray(tags) ? tags : []).map((t) => slugify(t)).filter(Boolean))].slice(0, 20);

function latestSource(slug) {
  const dir = path.join(TRACKS, slug);
  try {
    const v = fs.readdirSync(dir).filter((f) => VERSION_RE.test(f.slice(0, -3)) && f.endsWith('.js')).sort().pop();
    return v ? fs.readFileSync(path.join(dir, v), 'utf8') : null;
  } catch { return null; }
}

function readTrack(slug) {
  const dir = path.join(TRACKS, slug);
  let meta;
  try { meta = JSON.parse(fs.readFileSync(path.join(dir, 'meta.json'), 'utf8')); } catch { return null; }
  const versions = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).map((f) => f.slice(0, -3)).filter((v) => VERSION_RE.test(v)).sort().reverse();
  // uses: the other tracks this one pulls in with beat('...'), read from its latest version
  let uses = [], source = '';
  if (versions[0]) {
    source = fs.readFileSync(path.join(dir, versions[0] + '.js'), 'utf8');
    uses = [...new Set([...source.replace(/\/\/.*$/gm, '').matchAll(/\bbeat\(\s*(["'`])(.+?)\1\s*\)/g)].map((m) => slugify(m[2])))];
  }
  // facts: tempo, key, layers, sounds and so on, read from the code (see facts.js).
  // A track's facts include the notes and sounds of the beats it uses.
  const usedSources = uses.map((u) => latestSource(u)).filter(Boolean);
  return { slug, name: meta.name || slug, tags: cleanTags(meta.tags), favorite: !!meta.favorite, versions, uses, facts: facts(source, usedSources) }; // versions: newest first
}

function listTracks() {
  if (!fs.existsSync(TRACKS)) return [];
  return fs.readdirSync(TRACKS, { withFileTypes: true })
    .filter((d) => d.isDirectory() && SLUG_RE.test(d.name))
    .map((d) => readTrack(d.name)).filter(Boolean)
    .sort((a, b) => (b.versions[0] || '').localeCompare(a.versions[0] || ''));
}

function saveTrack({ name, tags, code }) {
  const slug = slugify(name);
  if (!slug) throw Object.assign(new Error('A track needs a name.'), { status: 400 });
  if (typeof code !== 'string' || !code.trim()) throw Object.assign(new Error('There is no code to save.'), { status: 400 });
  const dir = path.join(TRACKS, slug);
  fs.mkdirSync(dir, { recursive: true });
  const existing = readTrack(slug);
  fs.writeFileSync(path.join(dir, 'meta.json'), JSON.stringify({ name: String(name).trim().slice(0, 120), tags: cleanTags(tags), favorite: !!existing?.favorite }, null, 2) + '\n');
  // A new version is written only when the code changed; a tags-only save adds none.
  const latest = existing?.versions[0];
  const unchanged = latest && fs.readFileSync(path.join(dir, latest + '.js'), 'utf8') === code;
  if (!unchanged) fs.writeFileSync(path.join(dir, new Date().toISOString().replace(/[:.]/g, '-') + '.js'), code);
  return readTrack(slug);
}

// Rename a track and/or set its favorite flag. A rename moves the folder, versions included.
function updateTrack(slug, { name, favorite }) {
  const t = readTrack(slug);
  if (!t) throw Object.assign(new Error('Not found.'), { status: 404 });
  let newSlug = slug;
  if (name !== undefined) {
    newSlug = slugify(name);
    if (!newSlug) throw Object.assign(new Error('A track needs a name.'), { status: 400 });
    if (newSlug !== slug) {
      if (fs.existsSync(path.join(TRACKS, newSlug))) throw Object.assign(new Error('Another track already has that name.'), { status: 409 });
      fs.renameSync(path.join(TRACKS, slug), path.join(TRACKS, newSlug));
    }
    t.name = String(name).trim().slice(0, 120);
  }
  if (favorite !== undefined) t.favorite = !!favorite;
  fs.writeFileSync(path.join(TRACKS, newSlug, 'meta.json'), JSON.stringify({ name: t.name, tags: t.tags, favorite: t.favorite }, null, 2) + '\n');
  return readTrack(newSlug);
}

// Delete moves the folder into tracks/.trash rather than erasing it.
function trashTrack(slug) {
  if (!readTrack(slug)) throw Object.assign(new Error('Not found.'), { status: 404 });
  const trash = path.join(TRACKS, '.trash');
  fs.mkdirSync(trash, { recursive: true });
  fs.renameSync(path.join(TRACKS, slug), path.join(trash, slug + '-' + new Date().toISOString().replace(/[:.]/g, '-')));
}

// ---- Remix: ask Claude for a variant of a beat --------------------------------
// Needs credentials for the Claude API: either `ant auth login`, or ANTHROPIC_API_KEY
// set in the shell that starts this server. Usage is billed to that account.
const REMIX_SYSTEM = `You write variations of short pieces of music written in Strudel, the JavaScript live-coding language (a port of TidalCycles). The person is learning to make music with code. They liked the piece they send you and want another one like it: recognisably related, but different enough to be worth hearing.

How to vary it:
- Keep what makes the piece what it is: its style, mood, and roughly its tempo and key, unless the person's direction says otherwise.
- Change two or three musical things, and make them audible: for example a new bass riff with the same feel, a different drum pattern, a filter that moves differently, a layer added or taken away, a different chord movement.
- Keep it about as long and as complex as the original. Do not turn a five-layer loop into an arrangement.
- If the person gives a direction, it takes priority over everything above.

How to write it:
- Reply with the code only: no explanation before or after, no Markdown fences. The reply is loaded straight into a code editor and run.
- Start with a comment of one or two lines saying what this variation changes compared with the original, in plain words.
- Keep the original's layout: a tempo line (setcpm), then one stack(...) with a short plain-language comment above each layer saying what it does musically. The person reads these comments to learn, so explain terms a beginner would not know.
- Only use Strudel functions and sample names that appear in the original, plus these, which are known to work here: note, s, stack, setcpm, bank("RolandTR909") with bd sd cp hh oh rim, the synths sawtooth square triangle sine, piano, gain, pan, attack, decay, sustain, release, lpf, lpq, lpenv, lpd, hpf, delay, delaytime, delayfeedback, room, struct, add, slow, fast, and the signals sine, saw, perlin with .range(a, b).slow(n). Mini-notation inside double quotes or backticks: ~ rests, [a b] subdivision, <a b> one per bar, a*4 repeats, a!3 repeats without speeding up, [a,b] together.
- Keep levels close to the original's gain values. Nobody checks the result by ear before it plays, so avoid anything that could be suddenly loud: no gain above 1, no distortion, no very high resonance (lpq above 20).
- If the piece uses beat('Some name'), that pulls in another saved piece by name. Keep those names exactly as written.`;

let anthropic; // created on the first remix, so the server starts without credentials
async function remix({ name, code, direction, error, previous }) {
  if (typeof code !== 'string' || !code.trim()) throw Object.assign(new Error('There is no code to remix.'), { status: 400 });
  const Anthropic = require('@anthropic-ai/sdk');
  anthropic ??= new Anthropic();
  const messages = [{
    role: 'user',
    content: `Here is "${String(name || 'Untitled').slice(0, 120)}":\n\n${code}\n\n`
      + (direction ? `My direction for the variation: ${String(direction).slice(0, 500)}` : 'Write a variation of it.'),
  }];
  // Second attempt: the page ran the first reply and it failed, so send it back with the error.
  if (error && previous) {
    messages.push({ role: 'assistant', content: String(previous) });
    messages.push({ role: 'user', content: `That failed when it ran, with this error:\n\n${String(error).slice(0, 2000)}\n\nSend the whole piece again with that fixed.` });
  }
  try {
    const response = await anthropic.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      system: REMIX_SYSTEM,
      messages,
      // If the model declines a request, the API retries it on a fallback model in the same call.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    });
    if (response.stop_reason === 'refusal') throw Object.assign(new Error('Claude declined to remix this.'), { status: 502 });
    if (response.stop_reason === 'max_tokens') throw Object.assign(new Error('The remix was cut off before it finished. Try again.'), { status: 502 });
    let text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    text = text.replace(/^```[a-z]*\n/i, '').replace(/\n```$/, '').trim(); // in case it wrapped the code anyway
    if (!text) throw Object.assign(new Error('Claude sent back nothing. Try again.'), { status: 502 });
    return { code: text };
  } catch (e) {
    if (e.status && !(e instanceof Anthropic.APIError)) throw e; // one of the errors made above
    const say = (status, message) => Object.assign(new Error(message), { status });
    const setup = 'Run "ant auth login" in a terminal, or set ANTHROPIC_API_KEY, then restart the server.';
    if (e instanceof Anthropic.CredentialsError) throw say(503, 'Remix needs a Claude API sign-in. ' + setup);
    if (e instanceof Anthropic.AuthenticationError) throw say(503, 'The Claude API rejected the sign-in or key. ' + setup);
    if (e instanceof Anthropic.PermissionDeniedError) throw say(503, 'This Claude API account is not allowed to make that request: ' + e.message);
    if (e instanceof Anthropic.RateLimitError) throw say(429, 'The Claude API is rate limiting this account. Wait a moment and try again.');
    if (e instanceof Anthropic.APIConnectionError) throw say(502, 'Could not reach the Claude API. Check the network connection.');
    if (e instanceof Anthropic.APIError) throw say(502, `Claude API error ${e.status}: ${e.message}`);
    throw e;
  }
}

const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
};

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const parts = url.pathname.split('/').filter(Boolean);
  try {
    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
      return send(res, 200, fs.readFileSync(path.join(ROOT, 'index.html')), 'text/html');
    }
    // words.js: the page's words-to-beat generator (the only other file the page loads from here)
    if (req.method === 'GET' && url.pathname === '/words.js') {
      return send(res, 200, fs.readFileSync(path.join(ROOT, 'words.js')), 'text/javascript');
    }
    if (req.method === 'GET' && url.pathname === '/api/tracks') return send(res, 200, listTracks());
    // GET /api/version: the page polls this to notice a changed index.html (offer a reload)
    // or changed tracks (refresh the list). Both values only mean something when compared.
    if (req.method === 'GET' && url.pathname === '/api/version') {
      const tracks = require('crypto').createHash('sha1').update(JSON.stringify(listTracks())).digest('hex');
      return send(res, 200, { ui: Math.max(...['index.html', 'words.js'].map((f) => fs.statSync(path.join(ROOT, f)).mtimeMs)), tracks });
    }
    // GET /api/tracks/<slug>/<version> returns that version's code
    if (req.method === 'GET' && parts.length === 4 && parts[0] === 'api' && parts[1] === 'tracks') {
      const [, , slug, version] = parts;
      if (!SLUG_RE.test(slug) || !VERSION_RE.test(version)) return send(res, 400, { error: 'Bad track or version.' });
      const file = path.join(TRACKS, slug, version + '.js');
      if (!fs.existsSync(file)) return send(res, 404, { error: 'Not found.' });
      return send(res, 200, fs.readFileSync(file, 'utf8'), 'text/plain');
    }
    if (req.method === 'POST' && url.pathname === '/api/tracks') {
      // Requiring JSON keeps other websites from posting here with a plain form.
      if (!/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'Send JSON.' });
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 1e6) req.destroy(); });
      req.on('end', () => {
        try { send(res, 200, saveTrack(JSON.parse(body))); }
        catch (e) { send(res, e.status || 500, { error: e.message }); }
      });
      return;
    }
    // POST /api/remix with {name, code, direction} returns {code}: a variant written by Claude
    if (req.method === 'POST' && url.pathname === '/api/remix') {
      if (!/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'Send JSON.' });
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 1e6) req.destroy(); });
      req.on('end', async () => {
        try { send(res, 200, await remix(JSON.parse(body))); }
        catch (e) { send(res, e.status || 500, { error: e.message }); }
      });
      return;
    }
    // PATCH /api/tracks/<slug> with {name} and/or {favorite}; DELETE /api/tracks/<slug>
    if (parts.length === 3 && parts[0] === 'api' && parts[1] === 'tracks' && SLUG_RE.test(parts[2])) {
      if (req.method === 'DELETE') { trashTrack(parts[2]); return send(res, 200, { ok: true }); }
      if (req.method === 'PATCH') {
        if (!/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'Send JSON.' });
        let body = '';
        req.on('data', (c) => { body += c; if (body.length > 1e4) req.destroy(); });
        req.on('end', () => {
          try { send(res, 200, updateTrack(parts[2], JSON.parse(body))); }
          catch (e) { send(res, e.status || 500, { error: e.message }); }
        });
        return;
      }
    }
    send(res, 404, { error: 'Not found.' });
  } catch (e) {
    send(res, 500, { error: e.message });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Sketchpad: http://localhost:${PORT}`));
