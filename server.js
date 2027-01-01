// Sketchpad server: serves index.html and stores tracks as plain files.
// Run with:  node server.js   then open http://localhost:4321
// Listens on this machine only. The one dependency, @anthropic-ai/sdk, is used only
// by the Remix and Compose buttons; everything else works without it.
//
// Your pieces are stored outside this folder, in ~/.toka/tracks (set TOKA_TRACKS to keep
// them somewhere else), one folder per track:
//   <slug>/meta.json                 {"name": "...", "tags": ["..."], "favorite": false}
//   <slug>/<timestamp>.js            one file per saved version
//   .trash/<slug>-<timestamp>/       deleted tracks, kept so they can be put back by hand
// presets/ in this folder holds the pieces that come with the sketchpad, laid out the same
// way. The server only reads them: loading a preset copies its folder into your tracks.
// Nothing derived is stored: each track's facts (tempo, key, ...) are read from its code on every request.
const http = require('http');
const { facts } = require('./facts');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PORT = Number(process.env.PORT) || 4321;
const ROOT = __dirname;
const PRESETS = path.join(ROOT, 'presets');
const TRACKS = process.env.TOKA_TRACKS ? path.resolve(process.env.TOKA_TRACKS) : path.join(os.homedir(), '.toka', 'tracks');
const VERSION_RE = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z$/;
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const slugify = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const cleanTags = (tags) => [...new Set((Array.isArray(tags) ? tags : []).map((t) => slugify(t)).filter(Boolean))].slice(0, 20);

// root is the folder to read from: your tracks, or the presets.
function latestSource(slug, root = TRACKS) {
  const dir = path.join(root, slug);
  try {
    const v = fs.readdirSync(dir).filter((f) => VERSION_RE.test(f.slice(0, -3)) && f.endsWith('.js')).sort().pop();
    return v ? fs.readFileSync(path.join(dir, v), 'utf8') : null;
  } catch { return null; }
}

function readTrack(slug, root = TRACKS) {
  const dir = path.join(root, slug);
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
  const usedSources = uses.map((u) => latestSource(u, root)).filter(Boolean);
  return { slug, name: meta.name || slug, tags: cleanTags(meta.tags), favorite: !!meta.favorite, versions, uses, facts: facts(source, usedSources) }; // versions: newest first
}

function listTracks(root = TRACKS) {
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root, { withFileTypes: true })
    .filter((d) => d.isDirectory() && SLUG_RE.test(d.name))
    .map((d) => readTrack(d.name, root)).filter(Boolean)
    .sort((a, b) => (b.versions[0] || '').localeCompare(a.versions[0] || ''));
}

// The presets, each marked with whether a piece of that name is already in your tracks.
const listPresets = () => listTracks(PRESETS)
  .map(({ slug, name, tags, uses, facts }) => ({ slug, name, tags, uses, facts, loaded: fs.existsSync(path.join(TRACKS, slug)) }))
  .sort((a, b) => a.name.localeCompare(b.name));

// Copy presets into your tracks: the ones named, or all of them. A preset brings the beats
// it plays with beat('Name'). A piece you already have under that name is left as it is.
function loadPresets({ slugs, all }) {
  const have = new Map(listTracks(PRESETS).map((p) => [p.slug, p]));
  const want = new Set();
  const add = (slug) => { if (have.has(slug) && !want.has(slug)) { want.add(slug); have.get(slug).uses.forEach(add); } };
  (all ? [...have.keys()] : Array.isArray(slugs) ? slugs.map(String) : []).forEach(add);
  if (!want.size) throw Object.assign(new Error('No such preset.'), { status: 404 });
  const loaded = [];
  for (const slug of want) {
    const to = path.join(TRACKS, slug);
    if (fs.existsSync(to)) continue;
    fs.mkdirSync(to, { recursive: true });
    for (const f of fs.readdirSync(path.join(PRESETS, slug))) {
      if (f === 'meta.json' || (f.endsWith('.js') && VERSION_RE.test(f.slice(0, -3)))) fs.copyFileSync(path.join(PRESETS, slug, f), path.join(to, f));
    }
    loaded.push(slug);
  }
  return { loaded };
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

// Rename a track, set its tags and/or set its favorite flag. A rename moves the folder, versions included.
function updateTrack(slug, { name, tags, favorite }) {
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
  if (tags !== undefined) t.tags = cleanTags(tags);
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

// ---- Remix and Compose: ask Claude to write a piece ------------------------------
// Remix writes a variant of one piece; Compose arranges several beats into a track.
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

const COMPOSE_SYSTEM = `You arrange short loops, called beats, into one full track. The beats and the track are written in Strudel, the JavaScript live-coding language (a port of TidalCycles), in a sketchpad that adds a way to use one saved piece inside another. The person is learning to make music with code. They picked these beats and want to hear them as one piece of music with a shape: something that starts, builds, arrives, lets go and ends.

What the sketchpad gives you:
- beat('Name') is a saved beat as a pattern. Write the name exactly as it is sent, as plain text in single quotes. Use only the beats you are sent, and never copy a beat's code into the track.
- A beat is one stack(...) of layers. beat('Name').layer(n) is only its nth layer, counting from 1 in the order the layers are written; .layer(1, 3) is several of them. .onlyDrums() keeps the layers that have no pitch, and .onlyNotes() keeps the pitched ones.
- arrange([bars, pattern], [bars, pattern], ...) plays each pattern for that many bars, one after another. One bar is one cycle.
- The track's own setcpm(bpm/4) sets the tempo for everything in it. A beat's own setcpm is ignored when the beat is used in a track.

How to arrange:
- Build the track from sections of 4, 8 or 16 bars. Aim for 6 to 12 sections and two to four minutes, unless the person's direction says otherwise.
- Give it a shape. For example: a thin intro (a pad, the hats), parts coming in, a short build with the drums taken out, a whole beat as the arrival, a break, a second arrival, and an outro that thins out again. Not every track needs every one of these.
- Stack layers from different beats inside a section. That is what makes this a track instead of a playlist: one beat's drums under another's bass, one beat's pad over another's hats.
- Use every beat you are sent, each in a way that can be heard.
- Tempo: if the beats share a tempo, use it. If they do not, pick one, usually the tempo most of them have, and say in the opening comment which beats now play faster or slower than they were written.
- Key: pitched layers from beats in different keys clash when they are stacked. Read the notes of each beat. Only stack pitched layers that are in the same key. A beat in another key can still give its drums with .onlyDrums(), or have a section to itself.
- You may reshape a layer for one section with a method or two: .gain(n) sets its level (it replaces the layer's own gain, so read what the layer had first), .lpf(hz) dulls it, .hpf(hz) thins it, .room(n) moves it back, .fast(2) and .slow(2) change its speed, and any method the beats' own code uses is also safe.
- Nobody checks the result by ear before it plays, so nothing may be suddenly loud: no gain above 1, and when a section stacks many layers that were each mixed to be heard alone, turn some of them down.
- Do not write new note(...) or s(...) patterns of your own. Everything that sounds comes from the beats.
- If the person gives a direction, it takes priority over everything above.

How to write it:
- Reply with the code only: no explanation before or after, no Markdown fences. The reply is loaded straight into a code editor and run.
- The first line is // name: followed by a name for the track: two or three plain words that suit how it sounds, not the names of the beats. The sketchpad takes this line out and uses it as the track's name.
- Then a comment of two to five lines saying what the track does, its tempo and key, and anything a reader needs in order to change it, such as how the beats number their layers.
- Then the tempo line, setcpm(bpm/4) with the BPM in a comment after it, then one const for each beat, such as const ground = beat('Groundswell'), then one arrange(...).
- In arrange(...), write one section per line, with a comment at the end of the line saying in plain words what plays, such as: // intro: Groundswell's pad, Backwash's hats. The person reads these comments to learn, and changes the bar counts to reshape the track.`;

let anthropic; // created on first use, so the server starts without credentials
// Send one request to Claude and hand back the code it wrote. signal drops the request
// if the page cancels or goes away.
async function askClaude(system, messages, signal) {
  const Anthropic = require('@anthropic-ai/sdk');
  anthropic ??= new Anthropic();
  try {
    const response = await anthropic.beta.messages.create({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      system,
      messages,
      // If the model declines a request, the API retries it on a fallback model in the same call.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
    }, { signal });
    if (response.stop_reason === 'refusal') throw Object.assign(new Error('Claude declined to write this.'), { status: 502 });
    if (response.stop_reason === 'max_tokens') throw Object.assign(new Error('The reply was cut off before it finished. Try again.'), { status: 502 });
    let text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    text = text.replace(/^```[a-z]*\n/i, '').replace(/\n```$/, '').trim(); // in case it wrapped the code anyway
    if (!text) throw Object.assign(new Error('Claude sent back nothing. Try again.'), { status: 502 });
    return { code: text };
  } catch (e) {
    if (e.status && !(e instanceof Anthropic.APIError)) throw e; // one of the errors made above
    const say = (status, message) => Object.assign(new Error(message), { status });
    const setup = 'Run "ant auth login" in a terminal, or set ANTHROPIC_API_KEY, then restart the server.';
    if (e instanceof Anthropic.CredentialsError) throw say(503, 'This needs a Claude API sign-in. ' + setup);
    if (e instanceof Anthropic.AuthenticationError) throw say(503, 'The Claude API rejected the sign-in or key. ' + setup);
    if (e instanceof Anthropic.PermissionDeniedError) throw say(503, 'This Claude API account is not allowed to make that request: ' + e.message);
    if (e instanceof Anthropic.RateLimitError) throw say(429, 'The Claude API is rate limiting this account. Wait a moment and try again.');
    if (e instanceof Anthropic.APIConnectionError) throw say(502, 'Could not reach the Claude API. Check the network connection.');
    if (e instanceof Anthropic.APIError) throw say(502, `Claude API error ${e.status}: ${e.message}`);
    throw e;
  }
}
// Second attempt: the page ran the first reply and it failed, so send it back with the error.
const retry = (messages, error, previous) => {
  if (!error || !previous) return messages;
  return [...messages,
    { role: 'assistant', content: String(previous) },
    { role: 'user', content: `That failed when it ran, with this error:\n\n${String(error).slice(0, 2000)}\n\nSend the whole piece again with that fixed.` }];
};
const bad = (message) => Object.assign(new Error(message), { status: 400 });

function remix({ name, code, direction, error, previous }, signal) {
  if (typeof code !== 'string' || !code.trim()) throw bad('There is no code to remix.');
  const messages = [{
    role: 'user',
    content: `Here is "${String(name || 'Untitled').slice(0, 120)}":\n\n${code}\n\n`
      + (direction ? `My direction for the variation: ${String(direction).slice(0, 500)}` : 'Write a variation of it.'),
  }];
  return askClaude(REMIX_SYSTEM, retry(messages, error, previous), signal);
}

const MAX_BEATS = 8; // the most beats one composition takes (the page says the same)
function compose({ beats, direction, error, previous }, signal) {
  if (!Array.isArray(beats) || !beats.length) throw bad('There are no beats to compose from.');
  if (beats.length > MAX_BEATS) throw bad(`That is ${beats.length} beats. One track takes ${MAX_BEATS} at most.`);
  if (beats.some((b) => typeof b?.name !== 'string' || !b.name.trim() || typeof b.code !== 'string' || !b.code.trim())) throw bad('Every beat needs a name and its code.');
  const messages = [{
    role: 'user',
    content: beats.map((b) => `Beat '${b.name.slice(0, 120)}'${b.facts ? ` (${String(b.facts).slice(0, 120)})` : ''}:\n\n${b.code}`).join('\n\n\n')
      + '\n\n\n' + (direction ? `My direction for the track: ${String(direction).slice(0, 500)}` : `Arrange ${beats.length > 1 ? 'these beats' : 'this beat'} into a track.`),
  }];
  return askClaude(COMPOSE_SYSTEM, retry(messages, error, previous), signal);
}
const WRITERS = { '/api/remix': remix, '/api/compose': compose };

const send = (res, status, body, type = 'application/json') => {
  res.writeHead(status, { 'Content-Type': type + '; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(body) : body);
};

const server = http.createServer((req, res) => {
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
    // GET /api/presets lists the pieces that come with the sketchpad.
    // POST /api/presets with {slugs: [...]} or {all: true} copies them into your tracks and returns {loaded: [slug, ...]}
    if (req.method === 'GET' && url.pathname === '/api/presets') return send(res, 200, listPresets());
    if (req.method === 'POST' && url.pathname === '/api/presets') {
      if (!/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'Send JSON.' });
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 1e4) req.destroy(); });
      req.on('end', () => {
        try { send(res, 200, loadPresets(JSON.parse(body))); }
        catch (e) { send(res, e.status || 500, { error: e.message }); }
      });
      return;
    }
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
    // POST /api/compose with {beats: [{name, facts, code}], direction} returns {code}: a track that arranges them
    if (req.method === 'POST' && WRITERS[url.pathname]) {
      if (!/^application\/json/.test(req.headers['content-type'] || '')) return send(res, 415, { error: 'Send JSON.' });
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 1e6) req.destroy(); });
      req.on('end', async () => {
        // If the page goes away or cancels before the answer, stop asking Claude.
        const gone = new AbortController();
        res.on('close', () => { if (!res.writableEnded) gone.abort(); });
        try { send(res, 200, await WRITERS[url.pathname](JSON.parse(body), gone.signal)); }
        catch (e) { if (!gone.signal.aborted) send(res, e.status || 500, { error: e.message }); }
      });
      return;
    }
    // PATCH /api/tracks/<slug> with any of {name}, {tags}, {favorite}; DELETE /api/tracks/<slug>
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
});

// Run with node, the server starts here. The Mac app (app.js) loads this file instead
// and starts the server itself, on a port of its own.
if (require.main === module) server.listen(PORT, '127.0.0.1', () => console.log(`Sketchpad: http://localhost:${PORT}\nYour tracks: ${TRACKS}`));
module.exports = { server };
