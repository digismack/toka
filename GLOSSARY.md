# Glossary

The words this project uses, and what each one means here. Add to it as new things
get names. When two words could mean the same thing, this file says which one wins.

## What you make

- **Piece**: anything saved in the sketchpad. Every piece is either a beat or a track.
- **Beat**: a short loop, usually one `stack(...)` of a few layers, that sounds complete
  by itself and repeats every few bars. Tagged `beat`.
- **Track**: a longer piece built from saved beats with `beat('Name')`, usually laid
  out in time with `arrange(...)`. Tagged `track`.
- **Layer**: one line of a beat's `stack(...)`: the kick, the bass, the chords. Layers
  are numbered from 1 in the order written, which is what `.layer(n)` picks out.
- **Section**: one row of a track's `arrange(...)`: a number of bars and what plays
  during them. Sections are the tabs along the top of the now playing view. Not "step"
  (see below) and not "part".
- **Version**: one saved state of a piece's code. Saving changed code adds a version;
  old ones stay.

## Time

- **Bar**: four beats of the pulse. Every piece here sets its tempo so that one Strudel
  cycle is one bar, so "bar" and "cycle" mean the same thing in this project. Say bar.
- **Step**: one slot inside a quoted pattern. `"bd ~ bd ~"` has four steps. A step is
  the smallest unit of rhythm; a section is the largest.
- **Tempo**: speed in beats per minute (BPM), set with `setcpm(bpm/4)`. Note the clash:
  "beat" in "beats per minute" is the musical pulse, not a saved beat.

## Facts and filter words

- **Facts**: what the sketchpad reads from a piece's code without running it: tempo,
  key, number of layers, the sounds used, and a track's length. Facts are never typed
  in or stored, so they cannot disagree with the code. A track's facts include the
  notes and sounds of the beats it uses.
- **Slow, mid, fast**: tempo bands. Slow is under 80 BPM, mid is 80 to 110, fast is
  above 110. The sleep beats are slow, the wind-down beats are mostly mid, house is fast.
- **Key**: the home note and whether the piece is major or minor, worked out from the
  notes written. A piece with only one or two different notes has a home note but no
  major or minor. A track whose beats are in keys that do not sit together has no key.
- **Drumless**: uses no drum sounds at all (no kick, snare, clap, hat or rimshot).
- **Four-on-the-floor**: a kick on every beat of the bar (`s("bd*4")`).
- **Broken**: has a kick, but not on every beat.
- **Kick, hats, clap, snare, rim, noise**: the piece uses that sound. "Hats" covers
  closed and open hi-hats; "noise" covers brown, pink and white noise.
- **Dark**, **flow-state**, **acid** and other style words are still tags typed by
  hand. They describe a mood, which the code alone does not say.

## The sketchpad

- **Sketchpad**: the app in this repo: the editor, the list of pieces, the transport.
- **Now playing view**: the panel under the editor while a track is sounding. It shows
  the track's sections, and the code of each beat in the current section with the
  steps sounding right now outlined.
- **Header**: the row along the top: play, pause and stop, then the piece that is
  sounding, its tempo and key, the position bar, and the bar it has reached. While
  stopped it names the piece Play would start.
- **Position bar**: the line in the header that fills as a piece plays, with a mark where
  each section starts. A beat fills it once per loop. Click it to jump to a bar.
- **Status line**: the row under the editor where the sketchpad says what happened:
  saved, exported, or what went wrong. Errors stay until the next message.
- **Jump**: clicking a section, or a point on the position bar, to play from that bar.
- **Kind**: whether a piece is a beat or a track. Every piece is one or the other.
  The kind is stored as the tag `beat` or `track`, but it is not typed: it is set with
  the picker.
- **Picker**: the Beat/Track pair of buttons beside the name. It sets the kind the
  piece in the editor is saved as. For a new piece it starts on Track if the code uses
  `arrange(...)` or `beat('...')`, and on Beat otherwise.
- **Tab**: Beats or Tracks, at the top of the list of pieces. The list shows one kind
  at a time, and each tab counts the pieces of its kind that match the filter.
- **Link**: a name under a piece in the list that opens another piece. "Uses" names the
  beats a piece pulls in with `beat('Name')`; "Used in" names the tracks that pull it in.
- **Group**: a collapsible heading in the Beats tab (Acid, Sleep). Groups come from
  tags. Tracks are not grouped. Not "section", which is reserved for arrangements.
- **Tag**: a label on a piece. The tags box holds style (`acid`, `sleep`,
  `downtempo`) and tempo (`96bpm`); the kind is set with the picker. In the list, a
  piece's row leaves out the tags it already shows another way: its group, and a tempo
  tag that agrees with the tempo read from the code.
- **Tool**: Export, Remix, Compose or Words. Each has a button at the end of the editor bar that
  opens a row under the bar: the tool's box, its button, and a line on how it works.
  One tool row is open at a time.
- **Preset**: a beat or track that comes with the sketchpad, in `presets/`. It is listed
  under your pieces and is not one of them until it is loaded.
- **Load**: to copy a preset into your pieces, with the beats it uses. Not "open", which
  puts a piece you already have in the editor. Clicking a preset does both.
- **Tracks folder**: where your pieces are stored, `~/.toka/tracks` unless `TOKA_TRACKS`
  names another folder. Outside the repository, so nothing saved is published.
- **Favorite**: a starred piece. Favorites lead their group.
- **Words**: a beat written from a typed phrase by `words.js`, loaded as a new unsaved
  piece and tagged `words`. Its lead has one note per syllable.
- **Syllable**: one sounded part of a spoken word ("se-ven" has two). In a words beat,
  each syllable is one note.
- **Stress**: the syllable of a word, or the words of a sentence, said with more weight
  ("SE-ven WEEKS and THREE DAYS"). Stressed syllables are written in capitals.
- **Foot**: a stressed syllable and the unstressed ones after it. A foot takes one beat
  of the bar. Borrowed from poetry.
- **Take**: one of the beats the same words can give. Take 1 is the plain reading;
  later takes change the feel, tempo, key and some of the notes.
- **Clipping**: what happens when sound is louder than the output can hold: the tops
  of the waves are cut off flat, which sounds harsh.
- **Limiter**: the last stage of the sketchpad's output. It turns the volume down for a
  moment when a peak would pass the ceiling, so nothing clips. Always on.
- **Ceiling**: the loudest the limiter lets the output get, a little under the most the
  output can hold.
- **Export**: rendering a piece to a WAV file without playing it. Not "record", which
  would mean capturing what is played live, jumps and edits included.
- **Loudness**: how loud an exported file is over its whole length, in LUFS, the unit
  loudness meters and streaming services use. Less negative is louder: -9 is about
  released club music, -14 is what streaming services play at. Not "volume", which is
  the gain of a layer, and not "peak", which is the single highest point.
- **Reference**: finished music by someone else, measured with `reference.js` to hold a
  piece up against. It is only measured, never sampled.
- **Tail**: the few seconds after the last bar of an export, where no new notes start
  and echoes and reverb fade out.
- **Remix**: a variation of the open piece written by Claude, loaded as a new unsaved piece.
- **Compose**: the tool that has Claude arrange saved beats into a track. The result is
  a new unsaved track tagged `composed`, which plays its beats with `beat('Name')`.
- **Select**: to mark a piece with the box on its row in the list. The boxes show while
  selecting is on: the button beside the filter turns it on and off; opening the Compose
  row or Cmd-clicking a piece turns it on. Turning it off clears the selection.
- **Selection bar**: the panel above the list while selecting is on. It tags, stars,
  composes or deletes everything selected.
