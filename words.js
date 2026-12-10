// Words to beat: turn a typed phrase into a beat whose tune comes from the phrase.
// Nothing here makes sound or asks anyone; it reads the words the way they would be
// spoken and writes Strudel code, laid out like the other pieces in tracks/.
//
// How the words become music:
//   syllables   each syllable is one note of the lead
//   stress      a stressed syllable starts a foot (see GLOSSARY.md) and sits higher;
//               the weak syllables after it share the rest of that beat
//   sentence    the tune drifts downward across a sentence, as a speaking voice does.
//               A full stop lands on the home note, a question mark ends high,
//               an exclamation mark ends on the home note an octave up
//   pauses      a comma is a short rest; the end of a sentence rests to the bar line
//   vowels      the lead's filter is shaped to each syllable's vowel, and bright
//               vowels (ee) sit a little higher than open ones (ah)
//   CAPITALS    a word typed in capitals is emphasised: higher, and held a full beat
// The rest of the beat follows: a rimshot taps every syllable, the bass plays on the
// stressed ones, and the chords are picked to fit the notes of each bar.
//
// wordsToBeat(text, { take }) returns { code, name, tags, read, bars, bpm, key }.
// The same text and take always give the same beat. take 0 is the plain reading;
// each later take changes the feel, tempo, key and some of the notes.
//
// Reading English by rule is approximate. The lists below cover the common words;
// anything else gets its stress on the first syllable.

(function () {
  // ---- Reading: words, syllables, stress ----------------------------------------

  // One-syllable words that are normally said without stress.
  const WEAK = new Set(`a an the and or but nor so if as than that of to in on at by for from with into
    is am are was were be been im its ive ill id youre theyre were hes shes thats theres
    i you he she it we they me him her us them my your his our their
    do does did has have had can could will would shall should may might must
    some this these those there then when while who whom whose which what where how
    just like till til cause cuz n yet up out off`.split(/\s+/));

  // Words stressed on their second syllable (most two-syllable words stress the first).
  const SECOND = new Set(`about above across again ago ahead alive alone along around asleep awake aware away
    because become became before began begin begun behind believe belong below beside between beyond
    today tonight tomorrow together forget forgot forgive forever forgotten hello goodbye okay alright
    myself yourself himself herself itself ourselves themselves without within upon until unless
    enough except explain exist escape enjoy instead inside outside perhaps pretend
    return remember receive remain repeat reply release relax regret refuse reveal remind
    decide deny desire destroy delay demand despite direct divide design describe deserve
    control confess confused complete compare collect connect contain consider continue
    surprise surround support suppose supply survive hotel guitar machine police amen
    another whatever whenever however wherever important imagine eleven banana potato tomato
    already amazing umbrella december november october september computer discover deliver
    example exactly apartment beginning becoming forgiven unknown undone untrue unreal
    alive apart arrive attack attend avoid award create mistake myself upset`.split(/\s+/));
  // Words stressed on their third syllable.
  const THIRD = new Set('understand understood underneath overcome introduce disappear disappoint entertain'.split(' '));

  // Words whose spelling hides how they are split, written out syllable by syllable.
  // word=split where the split drops letters that are not said (every is "ev-ry").
  const SPLIT = Object.fromEntries(`peo-ple be-ing do-ing go-ing see-ing i-de-a a-re-a real real-ly qui-et sci-ence
    po-em po-et li-on di-et gi-ant cre-ate cre-at-ed busi-ness beau-ti-ful eve-ning may-be vi-de-o ra-di-o
    an-y an-y-one an-y-thing an-y-where man-y fire hour hours our ours eye eyes are were where there here
    one once done gone none come some love have give live move the a-gain a-gainst o-cean
    lis-ten of-ten lit-tle to-wards cour-age mu-sic un-ion mil-lion bil-lion on-ion o-pin-ion
    some-thing some-times some-where some-one some-bod-y some-how
    every=ev-ry everything=ev-ry-thing everyone=ev-ry-one everybody=ev-ry-bod-y everywhere=ev-ry-where
    different=dif-frent interesting=in-tres-ting family=fam-ly camera=cam-ra favorite=fav-rite
    memory=mem-ry several=sev-ral average=av-rage chocolate=choc-late wednesday=wens-day`
    .split(/\s+/).map((s) => { const [word, split = word] = s.split('='); return [word.replace(/-/g, ''), split.split('-')]; }));

  // Endings that are words or syllables of their own, so a silent e before them stays
  // silent: "lonely" is lone + ly, "sometimes" is some + times.
  const ENDINGS = ['thing', 'where', 'body', 'times', 'time', 'light', 'place', 'ment', 'ness', 'less', 'side', 'land', 'line', 'work', 'room', 'self', 'ward', 'like', 'ful', 'how', 'day', 'way', 'one', 'ly', 'ty'];

  const DIGRAPHS = ['th', 'sh', 'ch', 'ph', 'wh', 'gh', 'ck', 'ng', 'qu'];

  // Numbers typed as digits are read out: 7 is "seven", 42 is "forty two".
  const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
  const TENS = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
  function sayNumber(n) {
    if (n < 20) return ONES[n];
    if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '');
    if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' ' + sayNumber(n % 100) : '');
    if (n < 1e6) return sayNumber(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + sayNumber(n % 1000) : '');
    return String(n).split('').map((d) => ONES[d]).join(' '); // longer than that: digit by digit
  }

  // Which letters of a word are vowels. y counts as a consonant at the start of a
  // word and between vowels (yes, beyond); u is silent after q, and after g before a vowel.
  function vowelFlags(w) {
    const isV = (c) => 'aeiou'.includes(c);
    return [...w].map((c, i) => {
      if (c === 'y') return !(i === 0 || (isV(w[i - 1]) && isV(w[i + 1] ?? '')));
      if (c === 'u' && i > 0 && isV(w[i + 1] ?? '') && (w[i - 1] === 'q' || w[i - 1] === 'g')) return false;
      return isV(c);
    });
  }

  // Split one word (lowercase letters only) into its syllables, as text.
  function splitWord(w) {
    if (SPLIT[w]) return SPLIT[w];
    // lone + ly, some + times: split off an ending when what is left ends in a silent e
    for (const end of ENDINGS) {
      const stem = w.slice(0, -end.length);
      if (!w.endsWith(end)) continue;
      const silentE = stem.length >= 3 && /[aeiouy][^aeiouy]+e$/.test(stem);
      const suffix = ['ly', 'ness', 'less', 'ment', 'ful'].includes(end) && stem.length >= 2 && /[aeiouy]/.test(stem); // dark + ness, slow + ly
      if (silentE || suffix) return [...splitWord(stem), end];
    }
    const v = vowelFlags(w), n = w.length;
    // Each run of vowels is the middle of one syllable. Some pairs are said as two (li-on, vid-e-o).
    let runs = []; // [start, end) of each vowel run
    for (let i = 0; i < n; i++) {
      if (!v[i]) continue;
      let j = i;
      while (j < n && v[j]) j++;
      runs.push([i, j]); i = j - 1;
    }
    const two = (a, b, i) => {
      const pair = a + b, before = w[i - 1] ?? '', after = w.slice(i + 2);
      if (pair === 'io') return !('tscgx'.includes(before) && after.startsWith('n')) && !(before === 't' && after.startsWith('us')) && !(before === 'c' && after.startsWith('us'));
      if (pair === 'ia') return !'tsc'.includes(before) || i < 2;
      if (pair === 'ie') return after === 'r' || after === 'st' || after === 't' || after.startsWith('nce') || after.startsWith('nt');
      return ['eo', 'ua', 'uo', 'iu', 'yi', 'ya', 'yo'].includes(pair);
    };
    runs = runs.flatMap(([a, b]) => {
      for (let i = a; i < b - 1; i++) if (two(w[i], w[i + 1], i)) return [[a, i + 1], [i + 1, b]];
      return [[a, b]];
    });
    // Silent endings: a final e (time), and the e of a final es or ed (times, loved),
    // unless it is the only vowel (the), or really sounded (table, boxes, wanted).
    if (runs.length > 1) {
      const [a, b] = runs[runs.length - 1], tail = w.slice(a), before = w[a - 1] ?? '', before2 = w.slice(Math.max(0, a - 2), a);
      const silent = (tail === 'e' && !(before === 'l' && a >= 2 && !v[a - 2]))
        || (tail === 'es' && !'sxzcg'.includes(before) && !['ch', 'sh'].includes(before2))
        || (tail === 'ed' && !'td'.includes(before));
      if (silent && b - a === 1) runs.pop();
    }
    if (!runs.length) return [w];
    // Cut between the vowel runs: one consonant goes with the next syllable (se-ven),
    // two or more are shared (win-dow), and pairs said as one sound stay together (mo-ther).
    const cuts = [];
    for (let k = 0; k < runs.length - 1; k++) {
      const from = runs[k][1], to = runs[k + 1][0], between = w.slice(from, to);
      let cut;
      if (between.length >= 2 && w.slice(to) === 'e' && between.endsWith('l')) cut = to - 2; // ta-ble, lit-tle
      else if (between.length <= 1) cut = between === 'x' ? to : from;
      else if (DIGRAPHS.includes(between)) cut = ['ck', 'ng'].includes(between) ? to : from;
      else cut = DIGRAPHS.includes(between.slice(0, 2)) && between.length > 2 ? from + 2 : from + 1;
      cuts.push(cut);
    }
    return [0, ...cuts].map((c, i) => w.slice(c, cuts[i] ?? n));
  }

  // The vowel sound of a syllable as one of a e i o u (ah, eh, ee, oh, oo), roughly.
  // last: it is the word's last syllable; only: it is the word's only syllable.
  const SOUND = { to: 'u', do: 'u', who: 'u', two: 'u', you: 'u', your: 'o', the: 'a', a: 'a', i: 'a', of: 'a', was: 'a', one: 'a', eye: 'a', eyes: 'a', said: 'e', says: 'e', what: 'a', are: 'a', were: 'e', their: 'e', there: 'e', where: 'e', they: 'e', through: 'u', move: 'u', love: 'a', some: 'a', come: 'a', done: 'a', none: 'a' };
  function vowelOf(syl, last, only) {
    if (only && SOUND[syl]) return SOUND[syl];
    const s = syl.replace(/^y/, '').replace(/qu/, 'q'), m = /[aeiouy]+/.exec(s);
    if (!m) return 'a';
    const nuc = m[0], after = s.slice(m.index + nuc.length);
    if (nuc.length === 1 && /^[^aeiouy]+e[sd]?$/.test(after) && last) return { a: 'e', i: 'a', o: 'o', u: 'u', e: 'i', y: 'a' }[nuc]; // time, late, home
    if (/^(ee|ea|ie|ey|ei)/.test(nuc)) return 'i';
    if (/^(ai|ay)/.test(nuc)) return 'e';
    if (/^(oo|ue|ui|eu)/.test(nuc)) return 'u';
    if (/^ou/.test(nuc)) return 'a';
    if (/^(oa|oe|au|oi|oy)/.test(nuc)) return 'o';
    if (nuc === 'i' && /^(gh|nd|ld)/.test(after)) return 'a'; // night, find, child
    if (nuc === 'a' && /^[wl]/.test(after) && only) return 'o'; // saw, all
    if (nuc === 'y') return only ? 'a' : 'i'; // my, but hap-py
    if (!after && only) return { e: 'i', i: 'a', o: 'o', a: 'a', u: 'u' }[nuc]; // me, hi, go
    if (nuc === 'u') return after ? 'a' : 'u'; // sun, but tru-ly
    return nuc[0] === 'y' ? 'i' : nuc[0];
  }

  // Which syllable of a word carries the stress, counting from 0.
  function stressOf(w, count) {
    if (count < 2) return 0;
    if (THIRD.has(w)) return Math.min(2, count - 1);
    if (SECOND.has(w)) return 1;
    if (/(tion|sion|cian|cious|tious|cial|tial|ic|ics)$/.test(w)) return Math.max(0, count - 2); // va-CA-tion, e-LEC-tric
    if (/(ity|ical|ify|logy|graphy)$/.test(w)) return Math.max(0, count - 3); // e-lec-TRI-ci-ty
    if (/(teen|eer|ese|ette|oon|ique|esque)$/.test(w)) return count - 1; // sev-en-TEEN, bal-LOON
    return 0;
  }

  // Read the text into sentences of clauses of syllables.
  // A syllable is { text, vowel, stress: 0 weak | 1 stressed | 2 emphasised, weakWord, word }.
  function read(text) {
    const spoken = String(text).normalize('NFKD').replace(/[̀-ͯ]/g, '')
      .replace(/[‘’]/g, "'").replace(/&/g, ' and ').replace(/%/g, ' percent ')
      .replace(/(\d),(?=\d{3})/g, '$1').replace(/\d+/g, (d) => ' ' + sayNumber(Number(d)) + ' ');
    const sentences = [];
    let wordCount = 0;
    for (const m of spoken.matchAll(/([^.!?\n…]+)([.!?…]*|\n|$)/g)) {
      const end = m[2].includes('?') ? '?' : m[2].includes('!') ? '!' : '.';
      const clauses = [];
      for (const part of m[1].split(/[,;:()—–]|\s-+\s|--/)) {
        const syls = [];
        for (const raw of part.match(/[A-Za-z']+/g) ?? []) {
          const w = raw.toLowerCase().replace(/'/g, '');
          if (!w) continue;
          const loud = raw.length > 1 && raw === raw.toUpperCase() && /[A-Z]/.test(raw); // typed in CAPITALS
          const parts = splitWord(w), at = stressOf(w, parts.length);
          const weakWord = parts.length === 1 && WEAK.has(w) && !loud;
          parts.forEach((p, i) => syls.push({
            text: p, vowel: vowelOf(p, i === parts.length - 1, parts.length === 1),
            stress: weakWord || i !== at ? 0 : loud ? 2 : 1, weakWord, word: wordCount,
          }));
          wordCount++;
        }
        if (!syls.length) continue;
        // Every clause needs a stress, and no run of weak syllables should go on too long
        // to say in one beat: lift every second one of a long run.
        if (!syls.some((s) => s.stress)) syls[syls.length > 2 ? 1 : 0].stress = 1;
        const first = syls.findIndex((s) => s.stress);
        for (let i = first - 3; i >= 0 && first > 3; i -= 2) syls[i].stress = 1; // a long lead-in
        for (let i = first, run = 0; i < syls.length; i++) {
          if (syls[i].stress) { run = 0; continue; }
          run++;
          const left = syls.slice(i).findIndex((s) => s.stress); // weak syllables still to come, this one included
          const rest = left < 0 ? syls.length - i : left;
          if (run === 3 && rest >= 2) { syls[i].stress = 1; run = 0; }
        }
        clauses.push(syls);
      }
      if (clauses.length) sentences.push({ clauses, end });
    }
    return sentences;
  }

  // ---- Rhythm: put the syllables on a grid of sixteen steps to the bar -----------
  // Returns { events: [{ at, len, syl }], steps } with at and len in steps.
  // A foot is a stressed syllable and the weak ones after it. Each foot takes one beat
  // (four steps), so stresses fall on the beat. With push on, a one-syllable foot that
  // is followed straight away by another stress takes half a beat, which moves the
  // stresses after it off the beat.
  function place(sentences, push) {
    const events = [];
    let at = 0;
    const room = () => 16 - (at % 16);
    const put = (syls, lens, lead = 0) => { // lead: steps of rest first
      const total = lead + lens.reduce((a, b) => a + b, 0);
      if (total > room()) {
        // The foot would run over the bar line. A single note is cut short; anything else waits for the next bar.
        if (syls.length === 1 && !lead && room() >= 2) lens = [room()];
        else at += room() % 16;
      }
      at += lead;
      syls.forEach((syl, i) => { events.push({ at, len: lens[i], syl }); at += lens[i]; });
    };
    for (const { clauses } of sentences) {
      clauses.forEach((syls, c) => {
        const first = syls.findIndex((s) => s.stress);
        // The lead-in: weak syllables before the first stress are squeezed in just ahead of it.
        const pickup = syls.slice(0, first);
        if (pickup.length) put(pickup, pickup.length === 1 ? [2] : pickup.map(() => 1), pickup.length === 3 ? 1 : 2);
        else if (c > 0) at += push ? 2 : 4; // a comma with no lead-in after it: a short rest
        for (let i = first; i < syls.length;) {
          let j = i + 1;
          while (j < syls.length && !syls[j].stress) j++;
          const foot = syls.slice(i, j);
          const lens = foot.length === 1 ? [push && j < syls.length && foot[0].stress < 2 ? 2 : 4]
            : foot.length === 2 ? (foot[1].weakWord ? [3, 1] : [2, 2]) // "WEEKS and" leans on the stress; "SE-ven" is even
            : foot.length === 3 ? [2, 1, 1] : [1, 1, 1, 1];
          put(foot, lens);
          i = j;
        }
      });
      // End of the sentence: hold the last note to the next beat (at least a beat if the bar has room), then rest to the bar line.
      const last = events[events.length - 1];
      const grow = Math.min(room() % 16, Math.max((4 - (at % 4)) % 4, 4 - last.len));
      if (grow > 0) { last.len += grow; at += grow; }
      at += room() % 16;
    }
    return { events, steps: at };
  }

  // ---- Tune: a scale step for every syllable ---------------------------------------
  // Steps count along a five-note scale from the home note (0), so 5 is the home note
  // an octave up. Returned in the order the syllables are spoken.
  const BRIGHT = { i: 1, u: 0, e: 0, o: -1, a: -1 };
  function tune(sentences, rand, vary) {
    const out = [];
    sentences.forEach(({ clauses, end }, k) => {
      const syls = clauses.flat(), n = syls.length;
      const clauseEnds = new Set(); // index of the last syllable of each clause but the final one
      { let i = 0; clauses.slice(0, -1).forEach((c) => { i += c.length; clauseEnds.add(i - 1); }); }
      const lastStress = syls.findLastIndex((s) => s.stress);
      let prev = null;
      const steps = syls.map((s, i) => {
        let d = Math.round(2 * (1 - i / Math.max(1, n - 1))) + (k % 2) // the downward drift; every other sentence starts a step higher
          + [0, 2, 4][s.stress] + BRIGHT[s.vowel];
        if (vary && i < lastStress && rand() < 0.3) d += rand() < 0.5 ? 1 : -1;
        if (clauseEnds.has(i)) d += 1; // a comma: the voice lifts, more is coming
        if (prev !== null) d = Math.max(prev - 3, Math.min(prev + 3, d)); // no leaps wider than three scale steps
        d = Math.max(-2, Math.min(8, d));
        prev = d;
        return d;
      });
      // The cadence, from the last stressed syllable on.
      const tail = n - 1 - lastStress; // weak syllables after the last stress
      if (end === '?') { // a question rises
        const before = steps[lastStress - 1] ?? 1;
        steps[lastStress] = Math.max(before + 1, 2);
        for (let i = lastStress + 1; i < n; i++) steps[i] = steps[i - 1] + 1;
        steps[n - 1] = Math.max(steps[n - 1], 3);
      } else {
        const home = end === '!' ? 5 : 0;
        steps[lastStress] = tail ? home + 1 : home; // "SE-ven." steps down onto the home note
        for (let i = lastStress + 1; i < n; i++) steps[i] = home;
      }
      out.push(...steps);
    });
    return out;
  }

  // ---- Harmony ------------------------------------------------------------------------
  // Note names, spelled with flats or with sharps depending on the key.
  const FLAT = ['c', 'db', 'd', 'eb', 'e', 'f', 'gb', 'g', 'ab', 'a', 'bb', 'b'];
  const SHARP = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];
  const FLAT_KEYS = { minor: [0, 2, 3, 5, 7, 8, 10], major: [0, 3, 5, 8, 10] };
  const MODES = {
    minor: {
      five: [0, 3, 5, 7, 10], // the five-note scale the lead uses
      // chords as [root, third, fifth] in half steps above the home note, most wanted first
      chords: [[0, 3, 7], [8, 12, 15], [10, 14, 17], [5, 8, 12], [3, 7, 10], [7, 10, 14]],
      loops: [[0, 1, 4, 2], [0, 0, 1, 2], [0, 3, 1, 2], [0, 2, 1, 2]],
    },
    major: {
      five: [0, 2, 4, 7, 9],
      chords: [[0, 4, 7], [5, 9, 12], [7, 11, 14], [9, 12, 16], [2, 5, 9], [4, 7, 11]],
      loops: [[0, 2, 3, 1], [0, 3, 1, 2], [0, 1, 0, 2], [0, 3, 4, 2]],
    },
  };

  // ---- Writing the code ----------------------------------------------------------------
  const FEELS = [
    { name: 'house', tag: 'house', bpm: [120, 122, 124, 126] },
    { name: 'broken', tag: 'downtempo', bpm: [88, 92, 96, 100] },
    { name: 'slow', tag: 'downtempo', bpm: [72, 76, 80] },
  ];
  const TONICS = [9, 0, 2, 4, 7, 5, 11, 3]; // a c d e g f b eb

  function hash(s) { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function random(seed) { // a small repeatable random number generator
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  // Sixteen steps as "x ~ ~ ~  x ~ x ~  ...", a gap between beats.
  const grid = (on) => Array.from({ length: 16 }, (_, i) => (on.has(i) ? 'x' : '~') + (i % 4 === 3 && i < 15 ? ' ' : '')).join(' ');
  // One pattern per bar: a single quoted line for one bar, or <...> with a line for each.
  const perBar = (rows, indent) => rows.every((r) => r === rows[0]) ? `"${rows[0]}"`
    : '`<\n' + rows.map((r) => `${indent}  [${r}]`).join('\n') + `\n${indent}>\``;

  function wordsToBeat(text, { take = 0 } = {}) {
    const sentences = read(text);
    const all = sentences.flatMap((s) => s.clauses.flat());
    if (!all.length) throw new Error('There are no words in that.');
    if (all.length > 160) throw new Error('That is a lot of words for one beat. Try a verse at a time (up to about 160 syllables).');

    // What stays the same for a text, and what a new take changes.
    const seed = hash(all.map((s) => s.text).join(' '));
    const rand = random(seed + take * 7919);
    const pick = (list) => list[Math.floor(rand() * list.length)];
    const feel = FEELS[(seed + take) % FEELS.length];
    const bpm = pick(feel.bpm);
    const mode = rand() < 0.7 ? 'minor' : 'major';
    const tonic = pick(TONICS);
    const push = take % 2 === 1;
    const M = MODES[mode];
    const NAMES = FLAT_KEYS[mode].includes(tonic) ? FLAT : SHARP;
    const noteName = (midi) => NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);

    const { events, steps } = place(sentences, push);
    const used = Math.ceil(steps / 16);
    const bars = used <= 2 ? used : Math.ceil(used / 4) * 4;
    const degrees = tune(sentences, rand, take > 0);

    // The lead's home note sits between E3 and Eb4; the bass an octave or two below.
    const home = 52 + ((tonic - 52) % 12 + 12) % 12;
    const leadMidi = (d) => home + M.five[((d % 5) + 5) % 5] + 12 * Math.floor(d / 5);
    events.forEach((e, i) => { e.midi = leadMidi(degrees[i]); });

    // Chords. A short phrase loops over a four-bar set of chords. A longer one gets, for
    // each bar, the chord that holds the most of that bar's notes (stressed ones count double).
    const inBar = (b) => events.filter((e) => Math.floor(e.at / 16) === b);
    let chordAt; // bar -> index into M.chords
    if (bars <= 2) chordAt = pick(M.loops);
    else {
      chordAt = [];
      for (let b = 0; b < bars; b++) {
        const notes = inBar(b);
        const score = (c, rank) => notes.reduce((sum, e) => sum + (M.chords[c].some((p) => (p - (e.midi - home)) % 12 === 0) ? e.len * (e.syl.stress ? 2 : 1) : 0), 0)
          - rank * 0.5 - (c === chordAt[b - 1] ? 3 : 0) + (b === 0 && c === 0 ? 100 : 0);
        chordAt.push(M.chords.map((_, c) => c).sort((x, y) => score(y, y) - score(x, x))[0]);
      }
    }
    const bassRoot = (c) => { let m = 24 + ((tonic + M.chords[c][0]) % 12); if (m < 28) m += 12; return m; }; // E1 to D#2
    const chordNotes = (c) => { const root = bassRoot(c) + 24; return '[' + M.chords[c].map((p) => noteName(root + p - M.chords[c][0])).join(',') + ']'; };
    const bassLine = chordAt.map((c) => noteName(bassRoot(c))).join(' ');
    const chordLine = chordAt.map(chordNotes).join(' ');

    // Rhythms taken from the words: every syllable, and the stressed ones.
    const sylRows = [], stressRows = [];
    for (let b = 0; b < bars; b++) {
      const notes = inBar(b);
      sylRows.push(notes.length ? grid(new Set(notes.map((e) => e.at % 16))) : '~');
      const stressed = new Set(notes.filter((e) => e.syl.stress).map((e) => e.at % 16));
      stressRows.push(grid(stressed.size ? stressed : new Set([0, 10]))); // a bar with no words keeps the bass moving
    }

    // The lead, a bar at a time, in three lined-up rows: syllables, notes, vowels.
    const leadBars = [];
    for (let b = 0; b < bars; b++) {
      const notes = inBar(b);
      if (!notes.length) { leadBars.push('    note("~"), // a bar without words'); continue; }
      const cols = [];
      let at = b * 16;
      const rest = (len) => { if (len > 0) cols.push(['', '~', '~', len]); };
      for (const e of notes) {
        rest(e.at - at);
        cols.push([e.syl.stress ? e.syl.text.toUpperCase() : e.syl.text, noteName(e.midi), e.syl.vowel, e.len]);
        at = e.at + e.len;
      }
      rest((b + 1) * 16 - at);
      const cell = (c, row) => (row === 0 ? c[0] : c[row] + (c[3] > 1 ? '@' + c[3] : ''));
      const line = (row) => cols.map((c) => cell(c, row).padEnd(Math.max(cell(c, 0).length, cell(c, 1).length, cell(c, 2).length))).join(' ').trimEnd();
      leadBars.push(`    //     ${line(0)}\n    note("${line(1)}")\n  .vowel("${line(2)}"),`);
    }

    // How the text was read, for the comment at the top and the message in the sketchpad.
    const readLine = sentences.map((s) => s.clauses.map((c) => {
      const words = [];
      for (const syl of c) (words[syl.word] ??= []).push(syl.stress ? syl.text.toUpperCase() : syl.text);
      return words.filter(Boolean).map((w) => w.join('-')).join(' ');
    }).join(', ') + s.end).join(' ').replace(/\.$/, '');

    const keyName = NAMES[tonic][0].toUpperCase() + NAMES[tonic].slice(1) + ' ' + mode;
    const quoted = String(text).trim().split(/\n+/).map((l) => '// "' + l.trim() + '"').join('\n');
    const drums = {
      house: `  // drums: a kick on every beat, a clap on beats two and four, a hat between the beats
  s("bd*4").bank("RolandTR909"),
  s("~ cp ~ cp").bank("RolandTR909").gain(.6),
  s("[~ hh]*4").bank("RolandTR909").gain(.5),`,
      broken: `  // drums: a kick that leaves gaps, a snare on beats two and four, steady hats
  s("bd ~ ~ ~  ~ ~ ~ bd  ~ ~ bd ~  ~ ~ ~ ~").bank("RolandTR909"),
  s("~ sd ~ sd").bank("RolandTR909").gain(.6),
  s("hh*8").bank("RolandTR909").gain("[.3 .5]*4"),`,
      slow: `  // drums: a soft kick on beat one and just before beat four, and a quiet hat on each beat
  s("bd ~ [~ bd] ~").bank("RolandTR909").gain(.8),
  s("hh*4").bank("RolandTR909").gain(.25),`,
    }[feel.name];
    const pad = feel.name === 'house'
      ? `.struct("~ x ~ x").s("sawtooth").lpf(1400).decay(.12).sustain(0).room(.3).gain(.3)`
      : `.s("triangle").attack(.05).release(.3).room(.5).gain(.35)`;

    const code = `${quoted}
// A beat made from those words (take ${take + 1}), read as:
//   ${readLine}
// Capitals are the stressed syllables. Each syllable is one note of the lead: a stressed
// one starts a beat and sits higher, the tune drifts down across a sentence the way a
// voice does, and the last word lands on the home note (a question would end high).
setcpm(${bpm}/4) // ${bpm} BPM, one cycle = one bar. ${keyName}.

stack(
${drums}

  // syllables: a rimshot taps out every syllable, so the drums say the words too
  s("rim").struct(${perBar(sylRows, '  ')}).bank("RolandTR909").gain(.35),

  // bass: one note per bar, played on the stressed syllables only
  note("<${bassLine}>").struct(${perBar(stressRows, '  ')})
    .s("sawtooth").lpf(500).decay(.25).sustain(0),

  // chords: one per bar${bars > 2 ? ', each picked to hold the notes the words land on in that bar' : ', four of them, so the words come round over a new chord each time'}
  note("<${chordLine}>")
    ${pad},

  // lead: the words. One line of notes per bar with its syllables written above.
  // a4@2 means the note lasts two steps of the bar's sixteen, and ~ is a rest.
  // vowel shapes the sound like a mouth saying that vowel (a = ah, e = eh, i = ee, o = oh, u = oo).
  cat(
${leadBars.join('\n')}
  ).s("sawtooth").lpf(3000).attack(.01).decay(.2).sustain(.6).release(.12)
    .room(.3).delay(.2).delaytime(.375).delayfeedback(.3).gain(.45)
)
`;
    const title = String(text).trim().split(/\n/)[0].replace(/\s+/g, ' ').slice(0, 40).trim();
    return { code, name: title, tags: ['beat', 'words', feel.tag], read: readLine, bars, bpm, key: keyName, feel: feel.name, take };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { wordsToBeat, read, splitWord };
  else globalThis.wordsToBeat = wordsToBeat;
})();
