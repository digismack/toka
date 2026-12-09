# toka

*Papiamentu: to play. Music written as code, and a sketchpad to write it in. Personal.*

Sister project to pinta (to paint). toka is where the sound lives: house, acid and
sleep music written in [Strudel](https://strudel.cc), the JavaScript live-coding
language, with a small local app for writing, saving and remixing it. Live visuals
and projection are where it is headed next.

```
index.html         the sketchpad: Strudel editor, track list, transport
server.js          local server: serves the page, stores tracks as plain files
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
- **Delete** moves a track's folder to `tracks/.trash/` instead of erasing it.
- **`beat('Name')`** pulls another saved piece into the current one by name, so short
  loops can be chained into longer tracks. `tracks/descent/` shows the pattern: five
  sleep beats arranged into one night-long piece.
- **Remix** asks Claude to write a variation of the open piece as a new unsaved track.
  It is optional and needs Claude API credentials: set `ANTHROPIC_API_KEY` in the
  shell that starts the server. Usage is billed to that account. Everything else
  works without it.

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
