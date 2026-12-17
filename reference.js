// Measures finished music so a piece can be held up against it: tempo, key, loudness,
// how the energy is spread from low to high, and where the kick drops out and comes back.
// It only reads the audio and prints numbers. Nothing is copied, cut up or kept.
//
//   node reference.js ~/Audio                 every flac, mp3, wav, m4a and aiff under the folder
//   node reference.js one.flac two.wav        or just the files named
//   node reference.js --json ~/Audio          the same numbers as JSON
//   node reference.js --against ~/Audio/Album export.wav
//                                             measure export.wav, then show how far it sits
//                                             from the middle of the album. --against also
//                                             takes a file saved with --json, which is quicker.
//
// Needs ffmpeg on the path. Files longer than 15 minutes (continuous mixes) are skipped,
// because one tempo and one key say nothing true about them.
//
// How far to trust it: loudness is ffmpeg's own EBU R128 meter and is exact. Tempo is a
// good guess for music with a steady beat, but can land on half or double. Key is the
// weakest: it is a best match, and a track that sits on one bass note gives it little to go on.

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const RATE = 22050, FRAME = 4096, HOP = 256, FPS = RATE / HOP;
const KINDS = ['.flac', '.mp3', '.wav', '.m4a', '.aiff', '.aif', '.ogg'];
const MAX_SECONDS = 15 * 60;
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
// The four bands the balance is given in, by their top edge in Hz.
const BANDS = [['sub', 60], ['bass', 250], ['mid', 2000], ['high', RATE / 2]];

function filesUnder(p) {
  const st = fs.statSync(p);
  if (st.isFile()) return KINDS.includes(path.extname(p).toLowerCase()) ? [p] : [];
  return fs.readdirSync(p).filter((n) => !n.startsWith('.')).sort().flatMap((n) => filesUnder(path.join(p, n)));
}

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args);
    const out = [], err = [];
    child.stdout.on('data', (d) => out.push(d));
    child.stderr.on('data', (d) => err.push(d));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, out: Buffer.concat(out), err: Buffer.concat(err).toString() }));
  });
}

async function seconds(file) {
  const r = await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]);
  return parseFloat(r.out.toString());
}

// One pass through ffmpeg: the loudness meter reads the file as it is, and a mono copy
// at a low sample rate comes back for everything else.
async function decode(file) {
  const r = await run('ffmpeg', ['-hide_banner', '-nostats', '-i', file,
    '-filter_complex', '[0:a:0]asplit[m][a];[m]ebur128=peak=true[x]',
    '-map', '[x]', '-f', 'null', '-',
    '-map', '[a]', '-ac', '1', '-ar', String(RATE), '-f', 'f32le', 'pipe:1']);
  if (r.code !== 0) throw new Error(r.err.trim().split('\n').pop());
  const sum = r.err.slice(r.err.lastIndexOf('Summary:'));
  const num = (re) => { const m = re.exec(sum); return m ? parseFloat(m[1]) : null; };
  const buf = r.out;
  return {
    samples: new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4)),
    lufs: num(/I:\s+(-?[\d.]+) LUFS/), range: num(/LRA:\s+(-?[\d.]+) LU/), peak: num(/Peak:\s+(-?[\d.]+) dBFS/),
  };
}

// In-place FFT, size a power of two.
const COS = new Float64Array(FRAME / 2), SIN = new Float64Array(FRAME / 2), WINDOW = new Float64Array(FRAME);
for (let i = 0; i < FRAME / 2; i++) { COS[i] = Math.cos(2 * Math.PI * i / FRAME); SIN[i] = Math.sin(2 * Math.PI * i / FRAME); }
for (let i = 0; i < FRAME; i++) WINDOW[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / FRAME);
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
  }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = n / size;
    for (let i = 0; i < n; i += size) {
      for (let k = 0; k < half; k++) {
        const c = COS[k * step], s = SIN[k * step], a = i + k, b = a + half;
        const tr = re[b] * c + im[b] * s, ti = im[b] * c - re[b] * s;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
    }
  }
}

// Walks the audio once and collects, per frame: how much new sound arrived (for tempo),
// the power below 150 Hz and in all (for sections); and over the whole file: the power
// in each band and in each of the twelve pitches.
function spectra(samples) {
  const frames = Math.max(0, Math.floor((samples.length - FRAME) / HOP) + 1);
  const bins = FRAME / 2, hz = RATE / FRAME;
  const flux = new Float32Array(frames), low = new Float32Array(frames), all = new Float32Array(frames);
  // A high note covers more FFT bins than a low one, so each bin counts for one over
  // the number of bins its note covers. Without that, plain noise leans towards B.
  const bandOf = new Uint8Array(bins), pitchOf = new Int8Array(bins).fill(-1), share = new Float64Array(bins);
  const noteOf = new Int16Array(bins), binsIn = new Map();
  for (let b = 0; b < bins; b++) {
    const f = b * hz;
    bandOf[b] = BANDS.findIndex(([, top]) => f < top);
    if (f < 100 || f > 4000) continue;
    noteOf[b] = Math.round(12 * Math.log2(f / 440));
    pitchOf[b] = ((noteOf[b] + 9) % 12 + 12) % 12;
    binsIn.set(noteOf[b], (binsIn.get(noteOf[b]) ?? 0) + 1);
  }
  for (let b = 0; b < bins; b++) if (pitchOf[b] >= 0) share[b] = 1 / binsIn.get(noteOf[b]);
  const bands = new Float64Array(BANDS.length), chroma = new Float64Array(12);
  const re = new Float64Array(FRAME), im = new Float64Array(FRAME);
  let prev = new Float32Array(bins), cur = new Float32Array(bins);
  const lowTop = Math.round(150 / hz);
  for (let n = 0; n < frames; n++) {
    const at = n * HOP;
    for (let i = 0; i < FRAME; i++) { re[i] = samples[at + i] * WINDOW[i]; im[i] = 0; }
    fft(re, im);
    let f = 0, lo = 0, total = 0;
    for (let b = 1; b < bins; b++) {
      const power = re[b] * re[b] + im[b] * im[b];
      total += power; bands[bandOf[b]] += power;
      if (b <= lowTop) lo += power;
      if (pitchOf[b] >= 0) chroma[pitchOf[b]] += Math.sqrt(power) * share[b];
      const mag = Math.log1p(100 * Math.sqrt(power) / FRAME * 4);
      cur[b] = mag;
      if (mag > prev[b]) f += mag - prev[b];
    }
    flux[n] = f; low[n] = lo; all[n] = total;
    [prev, cur] = [cur, prev];
  }
  return { flux, low, all, bands, chroma };
}

// Tempo: the beat makes the flux repeat. Each candidate tempo is scored by how well the
// flux matches itself one beat later, two beats later, and so on up to sixteen. Slower
// and faster readings of the same beat score alike, so tempos near 125 are preferred.
function tempo(flux) {
  const n = flux.length;
  const env = new Float32Array(n);
  const w = Math.round(FPS * 0.5);
  let sum = 0;
  for (let i = 0; i < Math.min(w, n); i++) sum += flux[i];
  for (let i = 0; i < n; i++) {         // take away the local average, keep what stands above it
    if (i + w < n) sum += flux[i + w];
    if (i - w - 1 >= 0) sum -= flux[i - w - 1];
    const count = Math.min(n - 1, i + w) - Math.max(0, i - w) + 1;
    env[i] = Math.max(0, flux[i] - sum / count);
  }
  const maxLag = Math.min(n - 1, Math.ceil(FPS * 60 / 60 * 16));
  const acf = new Float64Array(maxLag + 1);
  for (let lag = 0; lag <= maxLag; lag++) {
    let s = 0;
    for (let i = 0; i + lag < n; i++) s += env[i] * env[i + lag];
    acf[lag] = s / (n - lag);
  }
  if (!acf[0]) return null;
  const at = (x) => { const i = Math.floor(x), fr = x - i; return i + 1 > maxLag ? 0 : acf[i] * (1 - fr) + acf[i + 1] * fr; };
  let best = null, bestScore = -Infinity;
  for (let bpm = 60; bpm <= 200; bpm += 0.05) {
    const period = FPS * 60 / bpm;
    let s = 0, k = 0;
    for (let m = 1; m <= 16 && m * period <= maxLag; m++) { s += at(m * period); k++; }
    const prior = Math.exp(-0.5 * (Math.log2(bpm / 125) / 0.5) ** 2);
    const score = (s / k / acf[0]) * prior;
    if (score > bestScore) { bestScore = score; best = bpm; }
  }
  return Math.round(best * 10) / 10;
}

// Key, the same Krumhansl-Schmuckler match facts.js uses on written notes, here on the
// sound itself. `sure` is how far the winner stands above the runner-up, 0 to 1.
function key(chroma) {
  const mean = (x) => x.reduce((s, v) => s + v, 0) / x.length;
  const corr = (a, b) => {
    const ma = mean(a), mb = mean(b);
    let top = 0, da = 0, db = 0;
    for (let i = 0; i < 12; i++) { top += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
    return da && db ? top / Math.sqrt(da * db) : 0;
  };
  const scores = [];
  for (let tonic = 0; tonic < 12; tonic++) {
    const turned = Array.from({ length: 12 }, (_, i) => chroma[(i + tonic) % 12]);
    scores.push({ name: NAMES[tonic] + ' major', r: corr(turned, MAJOR) }, { name: NAMES[tonic] + ' minor', r: corr(turned, MINOR) });
  }
  scores.sort((a, b) => b.r - a.r);
  return { name: scores[0].name, sure: Math.round((scores[0].r - scores[1].r) * 100) / 100 };
}

// Sections: the track is cut into half bars, and each is marked as having the kick's
// low end or not. Runs of the same mark, at least two bars long, are the sections.
// The half bars are counted from the start of the file, not from a found downbeat, so
// an edge can be up to half a bar out.
function sections(low, all, bpm) {
  if (!bpm) return [];
  const per = FPS * 240 / bpm / 2;      // frames in half a bar
  const count = Math.floor(low.length / per);
  const lowDb = [], allDb = [];
  for (let i = 0; i < count; i++) {
    let lo = 0, total = 0;
    const from = Math.round(i * per), to = Math.round((i + 1) * per);
    for (let f = from; f < to; f++) { lo += low[f]; total += all[f]; }
    lowDb.push(10 * Math.log10(lo / (to - from) + 1e-12)); allDb.push(10 * Math.log10(total / (to - from) + 1e-12));
  }
  const sorted = (x) => [...x].sort((a, b) => a - b);
  const loud = sorted(allDb)[Math.floor(count * 0.9)], heavy = sorted(lowDb)[Math.floor(count * 0.9)];
  let first = 0, last = count - 1;       // leave off silence at either end
  while (first < last && allDb[first] < loud - 40) first++;
  while (last > first && allDb[last] < loud - 40) last--;
  const marks = [];
  for (let i = first; i <= last; i++) marks.push(lowDb[i] > heavy - 8);
  const runs = [];
  for (const m of marks) { if (runs.length && runs.at(-1).kick === m) runs.at(-1).halves++; else runs.push({ kick: m, halves: 1 }); }
  for (let changed = true; changed && runs.length > 1;) {   // fold runs under two bars into a neighbour
    changed = false;
    const i = runs.findIndex((r) => r.halves < 4);
    if (i < 0) break;
    const into = i === 0 ? 1 : i === runs.length - 1 ? i - 1 : (runs[i - 1].halves >= runs[i + 1].halves ? i - 1 : i + 1);
    runs[into].halves += runs[i].halves; runs.splice(i, 1); changed = true;
    for (let j = runs.length - 1; j > 0; j--) if (runs[j].kick === runs[j - 1].kick) { runs[j - 1].halves += runs[j].halves; runs.splice(j, 1); }
  }
  return runs.map((r) => ({ kick: r.kick, bars: Math.round(r.halves / 2) }));
}

async function measure(file) {
  const length = await seconds(file);
  if (!(length > 0)) throw new Error('no audio found');
  if (length > MAX_SECONDS) return { file, seconds: length, skipped: 'longer than 15 minutes' };
  const { samples, lufs, range, peak } = await decode(file);
  const s = spectra(samples);
  const total = s.bands.reduce((a, b) => a + b, 0) || 1;
  const bpm = tempo(s.flux);
  return {
    file, seconds: length, bpm, key: key(s.chroma), lufs, range, peak,
    balance: Object.fromEntries(BANDS.map(([name], i) => [name, Math.round(10 * Math.log10(s.bands[i] / total + 1e-12) * 10) / 10])),
    sections: sections(s.low, s.all, bpm),
  };
}

const clip = (text, n) => (text.length > n ? text.slice(0, n - 1) + '…' : text.padEnd(n));
const fixed = (v, n, d = 1) => (v == null ? '' : v.toFixed(d)).padStart(n);
function line(r) {
  const name = clip(path.basename(r.file, path.extname(r.file)), 44);
  const time = `${Math.floor(r.seconds / 60)}:${String(Math.round(r.seconds % 60)).padStart(2, '0')}`.padStart(5);
  if (r.skipped) return `${name} ${time}  skipped: ${r.skipped}`;
  const b = r.balance;
  const parts = r.sections.map((s) => `${s.bars}${s.kick ? 'k' : '-'}`).join(' ');
  return `${name} ${time} ${fixed(r.bpm, 6)}  ${r.key.name.padEnd(9)}${r.key.sure < 0.05 ? '?' : ' '} ${fixed(r.lufs, 6)} ${fixed(r.range, 5)} ${fixed(r.peak, 5)}  ${fixed(b.sub, 6)} ${fixed(b.bass, 6)} ${fixed(b.mid, 6)} ${fixed(b.high, 6)}  ${parts}`;
}

// The middle value of each number across a set of measured tracks.
function middle(results) {
  const ok = results.filter((r) => r.bpm);
  const med = (pick) => { const v = ok.map(pick).filter((x) => x != null).sort((a, b) => a - b); return v.length ? v[Math.floor(v.length / 2)] : null; };
  return {
    count: ok.length, bpm: med((r) => r.bpm), lufs: med((r) => r.lufs), range: med((r) => r.range), peak: med((r) => r.peak),
    balance: Object.fromEntries(BANDS.map(([name]) => [name, med((r) => r.balance[name])])),
  };
}
const signed = (v, n) => (v == null || Number.isNaN(v) ? '' : (v > 0 ? '+' : '') + v.toFixed(1)).padStart(n);
const numbers = (label, r, f) => `${clip(label, 44)}       ${f(r.bpm, 6)}             ${f(r.lufs, 6)} ${f(r.range, 5)} ${f(r.peak, 5)}  ${BANDS.map(([name]) => f(r.balance[name], 6)).join(' ')}`;

async function main() {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  let against = null;
  const at = args.indexOf('--against');
  if (at >= 0) {
    const [, from] = args.splice(at, 2);
    if (!from) { console.error('--against needs a folder, or a file saved with --json'); process.exit(1); }
    if (from.endsWith('.json')) against = JSON.parse(fs.readFileSync(from, 'utf8'));
    else { against = []; for (const f of filesUnder(from)) { try { against.push(await measure(f)); } catch {} } }
    against = { from, ...middle(against) };
    if (!against.count) { console.error(`Nothing measurable in ${from}`); process.exit(1); }
  }
  const files = args.filter((a) => a !== '--json').flatMap(filesUnder);
  if (!files.length) { console.error('Usage: node reference.js [--json] <folder or audio files>'); process.exit(1); }
  const results = [];
  if (!json) {
    console.log(`${'Track'.padEnd(44)}  Time    BPM  Key         LUFS Range  Peak     Sub   Bass    Mid   High  Sections in bars (k: kick, -: no kick)`);
  }
  let folder = null;
  for (const file of files) {
    if (!json && path.dirname(file) !== folder) { folder = path.dirname(file); console.log(`\n${folder}`); }
    try {
      const r = await measure(file);
      if (against && !r.skipped) {
        const d = (a, b) => (a == null || b == null ? null : Math.round((a - b) * 10) / 10);
        r.difference = { bpm: d(r.bpm, against.bpm), lufs: d(r.lufs, against.lufs), range: d(r.range, against.range), peak: d(r.peak, against.peak),
          balance: Object.fromEntries(BANDS.map(([name]) => [name, d(r.balance[name], against.balance[name])])) };
      }
      results.push(r);
      if (!json) console.log(line(r));
      if (!json && r.difference) {
        console.log(numbers(`  middle of ${against.count} in ${path.basename(against.from)}`, against, fixed));
        console.log(numbers('  difference', r.difference, signed));
      }
    } catch (err) {
      results.push({ file, error: err.message });
      if (!json) console.log(`${clip(path.basename(file), 44)}  could not read: ${err.message}`);
    }
  }
  if (json) console.log(JSON.stringify(results, null, 2));
}

main();
