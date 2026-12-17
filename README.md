# toka

*Papiamentu: to play. Music written as code, and a sketchpad to write it in. Personal.*

Sister project to pinta (to paint). toka is where the sound lives: house, acid, downtempo and
sleep music written in [Strudel](https://strudel.cc), the JavaScript live-coding
language, with a small local app for writing, saving and remixing it. Live visuals
and projection are where it is headed next.

```
index.html         the sketchpad: Strudel editor, track list, transport
server.js          local server: serves the page, stores tracks as plain files
facts.js           reads tempo, key, layers and sounds out of a piece's code
words.js           writes a beat from a typed phrase: syllables become notes
reference.js       measures finished music to compare against: `node reference.js <folder>`
presets/<slug>/    the pieces that come with it: meta.json plus one .js file per saved version
```

## Run it

Needs [Node.js](https://nodejs.org) 18 or newer.

```sh
npm install
npm start          # then open http://localhost:4321
```

The server listens on this machine only. The page loads Strudel and its fonts from
the web, so it needs a network connection.

Your own pieces are kept outside this folder, in `~/.toka/tracks`, one folder per piece
laid out like the presets. To keep them somewhere else, set `TOKA_TRACKS` to that folder
in the shell that starts the server. Nothing you save lands in the repository, so that
folder is yours to back up. If you saved pieces with a version that kept them in
`tracks/` here, move those folders to `~/.toka/tracks`.

## The sketchpad

- **Presets** are the beats and tracks that come with the sketchpad. The list starts
  empty, with the presets under it. Click one to copy it into your pieces and open it;
  a track brings the beats it uses. Load all copies every one. A loaded preset is an
  ordinary piece: change it, rename it, delete it. The copy in `presets/` is never
  changed, and a piece you already have under the same name is left as it is.
- **Save** (Cmd+S) writes a new version file each time the code changes. Old versions
  stay on disk and can be reopened.
- **Beats and Tracks** are separate tabs in the list, and the Beat/Track picker beside
  the name sets which one a piece is saved as. Under each piece the list names the
  beats it uses and the tracks that use it; click a name to open that piece.
- **Tags and favorites** sort the list. Tags are free text; the ones here mark style
  and tempo.
- **Filter** understands more than names and tags. Tempo, key, layers and sounds are
  read from each piece's code, so `slow`, `drumless`, `minor`, `key:cm`, `bpm:70-90`
  and `layers:<5` all work, several words narrow the list, and `-hats` leaves pieces out.
- **Delete** moves a piece's folder to `.trash/` in your tracks folder instead of erasing it.
- **`beat('Name')`** pulls another saved piece into the current one by name, so short
  loops can be chained into longer tracks. The preset Descent shows the pattern: five
  sleep beats arranged into one night-long piece.
- **Now playing** appears under the editor while a track built from beats is sounding:
  the sections of its `arrange(...)` with the current one filling up, and the code of each
  beat in use with the parts sounding right now outlined. Click a section to jump to it.
- **The header** says what is sounding, its tempo and key, and which bar it has reached.
  The line fills as it plays, with a mark where each section starts; click it to jump to
  a bar. Click the name to open the piece, if another one is in the editor.
- **Selecting**: press the select button beside the filter, or Cmd-click a piece, and
  each piece gets a box. The bar above the list then tags, stars, composes or deletes
  everything selected. In its tag box `dark, -house` adds one tag and removes another.
- **Export, Remix, Compose and Words** are the four buttons at the end of the editor bar. Each
  opens a row under the bar with its box, its button and a line on how it works.
- **Export** renders the open piece to a WAV file in your downloads folder, without
  playing it and much faster than real time. A track is exported for the whole of its
  `arrange(...)`; a beat for about 16 bars. To choose, press Export and fill in the bars box: `32` is
  the first 32 bars, `17-48` is bars 17 through 48. The last notes ring out for a few
  seconds after the end. One file holds 30 minutes at most; export a longer track in
  ranges. Playback stops while a piece is exported.
- **Loudness** is set in the Export row. Released music is much louder than what a
  piece plays at, because its peaks are held down so the rest can come up. Auto does
  that to a piece faster than 110 BPM: it raises the file towards -9 LUFS, about where
  released club music sits, but stops once the limiter would have to turn a peak down
  more than 6 dB, and it leaves a slower piece as played. "-9 LUFS, club" goes all the
  way whatever it costs, "-14 LUFS, streaming" matches what streaming services play
  at, and "As played" changes nothing. The status line says how loud the file was,
  how loud it is now, and how hard the limiter worked. Only the file changes; a piece
  plays in the sketchpad as before.
- **Limiter**: the last thing the sound passes through, when playing and when
  exporting. If the layers of a piece add up to more than the output can hold, it
  turns the volume down for that moment instead of letting the sound clip. Quieter
  sound passes through unchanged. After an export, the status line says how far the
  limiter had to turn the loudest peak down; more than a few dB means the piece is
  mixed too loud and would sound better with its layer gains lowered.
- **Words** makes a beat from a phrase or a line of lyrics. Press Words, type it in
  the words box and press Enter. Each syllable becomes one note of the lead: stressed syllables land
  on the beat and sit higher, the tune drifts down across a sentence the way a voice
  does, a comma is a short rest, a question mark ends high, and a word in CAPITALS is
  emphasised. A rimshot taps every syllable, the bass plays on the stressed ones, and
  the syllables are written above their notes in the code. Enter again writes another
  take: a different feel, tempo and key. It is all worked out by rule in `words.js`,
  on this machine; the reading of English is approximate.
- **Remix** asks Claude to write a variation of the open piece as a new unsaved track.
  It is optional and needs Claude API credentials: run `ant auth login`, or set
  `ANTHROPIC_API_KEY` in the shell that starts the server. Usage is billed to that
  account. Everything else works without it.
- **Compose** asks Claude to arrange saved beats into a track. Press Compose (or the
  select button beside the filter, or Cmd-click a beat) and each beat in the list gets
  a box. Select one to eight beats, add a direction if you have one ("slow build, about
  3 minutes") and press Enter. The track comes back as a new unsaved piece with a name of
  its own. It plays the beats by name with `beat('Name')` and picks out their layers,
  so it follows the beats when you edit them later, and every section is a line you can
  change. It needs the same credentials as Remix and is billed the same way.

The words used here (beat, track, layer, section, step) are pinned down in
[GLOSSARY.md](GLOSSARY.md).

## The music

Everything in `presets/` is a plain Strudel file with a comment above each layer saying
what it does musically. They were written while learning, so they are meant to be read.
Any of them can be pasted into [strudel.cc](https://strudel.cc) and played there,
except the ones that use `beat('...')`, which need the sketchpad.

## License

- The sketchpad (everything outside `presets/`) is licensed under the
  [GNU Affero General Public License v3.0](LICENSE) or later, the same license as Strudel.
- The music in `presets/` is licensed under
  [Creative Commons Attribution-ShareAlike 4.0](presets/LICENSE). Play it, remix it,
  share it; credit Tyler Morgan and keep the same license on what you make from it.
