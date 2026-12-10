// Facts about a piece, read from its code: tempo, key, layers, sounds, length.
// Nothing here runs the code or makes sound; it only reads the text. That keeps it
// fast and safe, and means the facts can never drift from the piece the way a
// hand-typed tag can. The price is that it only understands code written the way the
// pieces here are written (setcpm(bpm/4), note("..."), s("..."), stack, arrange).
//
// facts(code, usedCodes) returns:
//   bpm      tempo from setcpm, or null
//   key      { tonic: 'C', mode: 'minor' | 'major' | null } or null. The mode is null
//            when there are too few different notes to tell.
//   layers   how many layers the first stack(...) has, or null
//   sounds   drum sounds, noises and synths named in the code: ['bd', 'hh', 'sawtooth']
//   seconds  for a track with arrange(...): how long one pass takes, or null
//   words    plain words the filter understands: 'slow', 'drumless', 'kick', 'minor' ...
// usedCodes is the code of each beat the piece pulls in with beat('...'); their notes
// and sounds count as the piece's own.

const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const LETTER = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const DRUMS = ['bd', 'sd', 'cp', 'hh', 'oh', 'rim'];
const NOISES = ['brown', 'pink', 'white'];
const SYNTHS = ['sawtooth', 'square', 'triangle', 'sine', 'piano'];

// The speed words. Sleep and the slowest wind-down are slow; house is fast.
const SPEED = (bpm) => (bpm < 80 ? 'slow' : bpm <= 110 ? 'mid' : 'fast');

const stripComments = (code) => code.replace(/\/\/.*$/gm, '');
// Every quoted text handed to fn(...), for example strings(code, 'note').
const strings = (code, fn) => [...code.matchAll(new RegExp(`\\b${fn}\\(\\s*(["'\`])([\\s\\S]*?)\\1`, 'g'))].map((m) => m[2]);

// A pitch name such as 'eb' or 'f#' as a number from 0 (C) to 11 (B), or null.
function pitchClass(name) {
  const m = /^([a-g])([#sb]?)$/.exec(String(name).toLowerCase());
  if (!m) return null;
  return (LETTER[m[1]] + (m[2] === 'b' ? -1 : m[2] ? 1 : 0) + 12) % 12;
}

// How often each of the twelve pitches is written in note("...").
function pitchCounts(code) {
  const counts = new Array(12).fill(0);
  for (const str of strings(code, 'note')) {
    for (const m of str.matchAll(/(?<![a-z0-9#.])([a-g])([#sb]?)-?\d(?![a-z0-9])/gi)) counts[pitchClass(m[1] + m[2])]++;
    // notes written as numbers (60 is middle C)
    for (const m of str.matchAll(/(?<![\w.*!@(,:/-])(\d{2,3})(?:\.\d+)?(?![\w)])/g)) { const n = Number(m[1]); if (n >= 21 && n <= 108) counts[n % 12]++; }
  }
  return counts;
}

// Key finding, the Krumhansl-Schmuckler way: each key has a profile saying how much
// each pitch tends to be used in it. The key whose profile best matches the counts wins.
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88];
const MINOR = [6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
function correlation(a, b) {
  const mean = (x) => x.reduce((s, v) => s + v, 0) / x.length;
  const ma = mean(a), mb = mean(b);
  let top = 0, da = 0, db = 0;
  for (let i = 0; i < a.length; i++) { top += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
  return da && db ? top / Math.sqrt(da * db) : 0;
}
// The seven pitches of a key's scale, for telling whether two keys sit well together.
const scale = (key) => (key.mode === 'major' ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10]).map((n) => (n + NAMES.indexOf(key.tonic)) % 12);
const compatible = (a, b) => scale(a).filter((n) => scale(b).includes(n)).length >= 6;

// first: the first pitch written in the code, used to settle one common tie (see below).
function findKey(counts, first) {
  const distinct = counts.filter(Boolean).length;
  if (!distinct) return null;
  let best = null;
  for (let tonic = 0; tonic < 12; tonic++) {
    const rotated = counts.map((_, i) => counts[(i + tonic) % 12]); // counts as seen from this tonic
    for (const [mode, profile] of [['minor', MINOR], ['major', MAJOR]]) {
      const score = correlation(rotated, profile);
      if (!best || score > best.score) best = { tonic, mode, score };
    }
  }
  // One or two different notes cannot say major or minor; the most written one is the home note.
  if (distinct < 3) return { tonic: NAMES[counts.indexOf(Math.max(...counts))], mode: null };
  // A major key and the minor key three steps below it (C major and A minor) use the
  // same seven notes, so counting cannot tell them apart. The pieces here start their
  // bass line on the home note, so if the first note written is the other key's home, pick that one.
  const relative = best.mode === 'major' ? { tonic: (best.tonic + 9) % 12, mode: 'minor' } : { tonic: (best.tonic + 3) % 12, mode: 'major' };
  if (first === relative.tonic) best = relative;
  return { tonic: NAMES[best.tonic], mode: best.mode };
}

// The parts of the first fn(...) call, split at its top-level commas.
function args(code, fn) {
  const start = code.search(new RegExp(`\\b${fn}\\(`));
  if (start < 0) return null;
  const out = [];
  let depth = 0, quote = null, from = 0;
  for (let i = code.indexOf('(', start); i < code.length; i++) {
    const ch = code[i];
    if (quote) { if (ch === quote) quote = null; continue; }
    if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
    if ('([{'.includes(ch)) { if (depth++ === 0) from = i + 1; continue; }
    if (')]}'.includes(ch)) { if (--depth === 0) { out.push(code.slice(from, i)); break; } continue; }
    if (ch === ',' && depth === 1) { out.push(code.slice(from, i)); from = i + 1; }
  }
  return out.map((a) => a.trim()).filter(Boolean);
}

function soundsIn(code) {
  const found = new Set();
  for (const str of [...strings(code, 's'), ...strings(code, 'sound')]) {
    for (const w of str.match(/[a-z]+/gi) ?? []) if ([...DRUMS, ...NOISES, ...SYNTHS].includes(w.toLowerCase())) found.add(w.toLowerCase());
  }
  return found;
}

function facts(source, usedSources = []) {
  const code = stripComments(source);
  const all = [code, ...usedSources.map(stripComments)];

  // Tempo: setcpm(96/4) is 96 BPM; a bare setcpm(30) is 30 bars a minute, so 120 BPM.
  let bpm = null;
  const cpm = /\bsetcpm\(\s*([\d.]+)\s*(?:\/\s*([\d.]+)\s*)?\)/.exec(code);
  if (cpm) bpm = Math.round((cpm[2] ? Number(cpm[1]) / Number(cpm[2]) : Number(cpm[1])) * 4 * 10) / 10;

  const firstNote = (c) => { const m = /(?<![a-z0-9#.])([a-g])([#sb]?)-?\d/i.exec(strings(c, 'note').join(' ')); return m ? pitchClass(m[1] + m[2]) : null; };
  const counts = new Array(12).fill(0);
  for (const c of all) pitchCounts(c).forEach((n, i) => { counts[i] += n; });
  let key = findKey(counts, firstNote(all.find((c) => firstNote(c) !== null) ?? ''));
  // A track built from beats in keys that do not sit together (Descent walks through
  // several) has no single key, so none is claimed.
  const usedKeys = usedSources.map((u) => facts(u).key).filter((k) => k?.mode);
  if (usedKeys.some((a) => usedKeys.some((b) => !compatible(a, b)))) key = null;

  const usesBeats = /\bbeat\(/.test(code);
  const layers = usesBeats ? null : args(code, 'stack')?.length ?? null;

  const sounds = new Set();
  for (const c of all) for (const s of soundsIn(c)) sounds.add(s);

  // Length of one pass through arrange([bars, ...], ...).
  let seconds = null;
  const rows = args(code, 'arrange');
  if (rows && bpm) {
    const bars = rows.map((r) => Number(/^\[\s*([\d.]+)\s*,/.exec(r)?.[1])).filter((n) => n > 0);
    if (bars.length) seconds = Math.round(bars.reduce((a, b) => a + b, 0) * 240 / bpm);
  }

  const words = new Set();
  if (bpm) words.add(SPEED(bpm));
  if (key?.mode) words.add(key.mode);
  const has = (...names) => names.some((n) => sounds.has(n));
  if (has('bd')) words.add('kick');
  if (has('hh', 'oh')) words.add('hats');
  if (has('cp')) words.add('clap');
  if (has('sd')) words.add('snare');
  if (has('rim')) words.add('rim');
  if (has(...NOISES)) words.add('noise');
  if (!has(...DRUMS)) words.add('drumless');
  for (const s of SYNTHS) if (sounds.has(s)) words.add(s);
  // Four-on-the-floor: a kick on every beat of the bar. Anything else with a kick is broken.
  if (has('bd')) words.add(all.some((c) => strings(c, 's').some((str) => /^\s*bd\s*\*\s*4\s*$/.test(str))) ? 'four-on-the-floor' : 'broken');

  return { bpm, key, layers, sounds: [...sounds].sort(), seconds, words: [...words].sort() };
}

module.exports = { facts, pitchClass, NAMES };
