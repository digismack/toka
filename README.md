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
tracks/<slug>/     one folder per piece: meta.json plus one .js file per saved version
```

## Run it

Needs [Node.js](https://nodejs.org) 18 or newer.

```sh
npm install
npm start          # then open http://localhost:4321
```

The server listens on this machine only. The page loads Strudel and its fonts from
the web, so it needs a network connection.

## The sketchpad

- **Save** (Cmd+S) writes a new version file each time the code changes. Old versions
  stay on disk and can be reopened.
- **Tags and favorites** sort the list. Tags are free text; the ones here mark kind
  (`beat`, `track`), style and tempo.
- **Filter** understands more than names and tags. Tempo, key, layers and sounds are
  read from each piece's code, so `slow`, `drumless`, `minor`, `key:cm`, `bpm:70-90`
  and `layers:<5` all work, several words narrow the list, and `-hats` leaves pieces out.
- **Delete** moves a track's folder to `tracks/.trash/` instead of erasing it.
- **`beat('Name')`** pulls another saved piece into the current one by name, so short
  loops can be chained into longer tracks. `tracks/descent/` shows the pattern: five
  sleep beats arranged into one night-long piece.
- **Now playing** appears under the editor while a track built from beats is sounding:
  the sections of its `arrange(...)` with the current one filling up, and the code of each
  beat in use with the parts sounding right now outlined. Click a section to jump to it.
- **Export** renders the open piece to a WAV file in your downloads folder, without
  playing it and much faster than real time. A track is exported for the whole of its
  `arrange(...)`; a beat for about 16 bars. To choose, fill in the bars box: `32` is
  the first 32 bars, `17-48` is bars 17 through 48. The last notes ring out for a few
  seconds after the end. One file holds 30 minutes at most; export a longer track in
  ranges. Playback stops while a piece is exported.
- **Limiter**: the last thing the sound passes through, when playing and when
  exporting. If the layers of a piece add up to more than the output can hold, it
  turns the volume down for that moment instead of letting the sound clip. Quieter
  sound passes through unchanged. After an export, the message says how far the
  limiter had to turn the loudest peak down; more than a few dB means the piece is
  mixed too loud and would sound better with its layer gains lowered.
- **Words** makes a beat from a phrase or a line of lyrics. Type it in the words box
  and press Enter. Each syllable becomes one note of the lead: stressed syllables land
  on the beat and sit higher, the tune drifts down across a sentence the way a voice
  does, a comma is a short rest, a question mark ends high, and a word in CAPITALS is
  emphasised. A rimshot taps every syllable, the bass plays on the stressed ones, and
  the syllables are written above their notes in the code. Enter again writes another
  take: a different feel, tempo and key. It is all worked out by rule in `words.js`,
  on this machine; the reading of English is approximate.
- **Remix** asks Claude to write a variation of the open piece as a new unsaved track.
  It is optional and needs Claude API credentials: set `ANTHROPIC_API_KEY` in the
  shell that starts the server. Usage is billed to that account. Everything else
  works without it.

The words used here (beat, track, layer, section, step) are pinned down in
[GLOSSARY.md](GLOSSARY.md).

## The music

Everything in `tracks/` is a plain Strudel file with a comment above each layer saying
what it does musically. They were written while learning, so they are meant to be read.
Any of them can be pasted into [strudel.cc](https://strudel.cc) and played there,
except the ones that use `beat('...')`, which need the sketchpad.

## License

- The sketchpad (everything outside `tracks/`) is licensed under the
  [GNU Affero General Public License v3.0](LICENSE) or later, the same license as Strudel.
- The music in `tracks/` is licensed under
  [Creative Commons Attribution-ShareAlike 4.0](tracks/LICENSE). Play it, remix it,
  share it; credit Tyler Morgan and keep the same license on what you make from it.
