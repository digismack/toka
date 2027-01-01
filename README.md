# toka

*Papiamentu: to play.*

Music written as code, and a sketchpad to write it in. The music is house, acid,
downtempo and sleep music in [Strudel](https://strudel.cc), the JavaScript live-coding
language. The sketchpad is a small local app for writing, saving and remixing it.

A personal project, and the sister of pinta (to paint). Live visuals and projection
are where it is headed next.

## Run it

Needs [Node.js](https://nodejs.org) 18 or newer, and a network connection: the page
loads Strudel and its fonts from the web.

```sh
npm install
npm start            # in the browser, at http://localhost:4321
npm run app          # or in a window of its own
```

To get a Mac app for the Dock:

```sh
npm run app:build    # writes dist/mac-arm64/toka.app; drag it to Applications
```

The built app is a copy of the code as it was when built, so build it again after
changing the sketchpad. It is not signed, so it is for this machine only.

The browser and the app show the same pieces and can be open at once. Both listen on
this machine only.

## Your pieces

Pieces are plain files in `~/.toka/tracks`, one folder per piece. Nothing you save
lands in this repository, so that folder is yours to back up.

- **Save** (Cmd+S) writes a new version file when the code has changed. Old versions
  stay on disk and can be reopened.
- **Delete** moves a piece to `.trash/` in that folder instead of erasing it.
- To keep pieces somewhere else, set `TOKA_TRACKS` to that folder in your shell.

## The sketchpad

A piece is a **beat**, a short loop, or a **track**, which arranges beats into something
with a beginning and an end. Those words and a few others are pinned down in
[GLOSSARY.md](GLOSSARY.md).

### The list

- **Presets** are the pieces that come with the sketchpad. Click one to copy it into
  your pieces and open it. After that it is yours to change, rename or delete.
- **Beats and Tracks** are separate tabs. Under each piece the list names the beats it
  uses and the tracks that use it.
- **Filter** reads more than names and tags. Tempo, key, layers and sounds come from
  each piece's code, so `slow`, `minor`, `drumless`, `key:cm`, `bpm:70-90` and
  `layers:<5` all work. Several words narrow the list, and `-hats` leaves pieces out.
- **Select** several pieces with the button beside the filter, or Cmd-click, to tag,
  star, compose or delete them together.

### Playing

- **The header** says what is sounding, its tempo and key, and which bar it has
  reached. Click the line to jump to a bar.
- **Now playing** appears under the editor while a track plays: its sections, with the
  current one filling up, and the code of each beat with the sounding parts outlined.
- **A limiter** sits at the end of the sound. When the layers add up to more than the
  output can hold, it turns the volume down for that moment instead of clipping.

### Making

- **`beat('Name')`** pulls another saved piece into the current one, so short loops
  can be chained into longer tracks. The preset Descent shows how: five sleep beats
  arranged into one night-long piece.
- **Words** writes a beat from a phrase. Each syllable becomes a note: stressed ones
  land on the beat and sit higher, a comma is a rest, a question mark ends high. Press
  Enter again for another take. It is worked out by rule in `words.js`, on this machine.
- **Remix** asks Claude for a variation of the open piece.
- **Compose** asks Claude to arrange one to eight selected beats into a track. The
  track plays the beats by name, so it follows them when you edit them later.

Remix and Compose are optional. They need Claude API credentials: run `ant auth login`,
or set `ANTHROPIC_API_KEY` in your shell. Usage is billed to that account.

### Export

Export renders the open piece to a WAV file in your downloads folder, much faster than
real time. A track is exported whole and a beat for about 16 bars. To choose, fill in
the bars box: `32` is the first 32 bars, `17-48` is bars 17 through 48. One file holds
30 minutes at most.

Released music is much louder than a piece as it plays, so Export can raise the file:

| Loudness | What it does |
| --- | --- |
| Auto | Raises a piece faster than 110 BPM towards -9 LUFS, as far as it goes without squeezing the sound hard. Leaves a slower piece as played. |
| -9 LUFS, club | Goes all the way, whatever it costs. |
| -14 LUFS, streaming | Matches what streaming services play at. |
| As played | Changes nothing. |

Only the file changes. Afterwards the status line says how hard the limiter worked;
more than a few dB means the piece is mixed too loud and its layer gains should come down.

## The code

```
index.html         the sketchpad: Strudel editor, track list, transport
server.js          local server: serves the page, stores pieces as plain files
app.js             the Mac app: the same server and page in a window of their own
facts.js           reads tempo, key, layers and sounds out of a piece's code
words.js           writes a beat from a typed phrase
reference.js       measures finished music to compare against: `node reference.js <folder>`
presets/<slug>/    the pieces that come with it: meta.json plus one .js file per version
```

Everything in `presets/` is a plain Strudel file with a comment above each layer saying
what it does musically. They were written while learning, so they are meant to be read.
Any of them can be pasted into [strudel.cc](https://strudel.cc) and played there, except
the ones that use `beat('...')`, which need the sketchpad.

## License

- The sketchpad (everything outside `presets/`) is under the
  [GNU Affero General Public License v3.0](LICENSE) or later, the same license as Strudel.
- The music in `presets/` is under
  [Creative Commons Attribution-ShareAlike 4.0](presets/LICENSE). Play it, remix it,
  share it; credit Tyler Morgan and keep the same license on what you make from it.
