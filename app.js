// The Mac app: the sketchpad in a window of its own, with no terminal and no browser.
// Run with:  npm run app          (straight from this folder)
// Build:     npm run app:build    (writes dist/mac-arm64/toka.app)
// It starts the same server as `node server.js`, on a port of its own so both can run
// at once, and shows the page it serves. Your pieces are the same ones: ~/.toka/tracks.
const { app, BrowserWindow, dialog, shell } = require('electron');
const { execFile } = require('child_process');
const fs = require('fs');
const path = require('path');

// The page keeps its settings (sort order, open groups) per address, so the port stays
// the same from one launch to the next. If something else holds it, any free port does.
const PORT = 4322;
// What the server reads from the shell that starts it. An app opened from the Dock has
// no shell, so these are fetched from a login shell.
const FROM_SHELL = ['TOKA_TRACKS', 'ANTHROPIC_API_KEY'];

let win;

function shellEnv() {
  if (FROM_SHELL.every((k) => process.env[k])) return Promise.resolve();
  return new Promise((done) => {
    // env prints every variable the same way in any shell; the marks skip whatever the
    // shell's own startup files print around it.
    execFile(process.env.SHELL || '/bin/zsh', ['-ilc', 'echo __toka__; env; echo __toka__'], { timeout: 5000 }, (err, out) => {
      const env = String(out || '').split('__toka__')[1] || '';
      for (const k of FROM_SHELL) {
        const v = env.match(new RegExp(`^${k}=(.+)$`, 'm'))?.[1].trim();
        if (v && !process.env[k]) process.env[k] = v;
      }
      done(); // on failure the app starts anyway, with the default tracks folder
    });
  });
}

function listen(server) {
  return new Promise((done, fail) => {
    server.once('error', (e) => {
      if (e.code !== 'EADDRINUSE') return fail(e);
      server.once('error', fail);
      server.listen(0, '127.0.0.1');
    });
    server.once('listening', () => done(server.address().port));
    server.listen(PORT, '127.0.0.1');
  });
}

// A free name in the downloads folder: piece.wav, then piece 2.wav, piece 3.wav, ...
function downloadPath(name) {
  const { name: base, ext } = path.parse(path.basename(name));
  for (let n = 1; ; n++) {
    const file = path.join(app.getPath('downloads'), (n === 1 ? base : `${base} ${n}`) + ext);
    if (!fs.existsSync(file)) return file;
  }
}

function open(port) {
  const origin = `http://127.0.0.1:${port}`;
  win = new BrowserWindow({ width: 1440, height: 900, minWidth: 900, minHeight: 560, backgroundColor: '#111111', title: 'toka' });
  const web = win.webContents;

  // Export writes to the downloads folder, as the page says, without asking where.
  web.session.on('will-download', (event, item) => item.setSavePath(downloadPath(item.getFilename())));
  // Links to other sites open in the browser; the window only ever shows the sketchpad.
  web.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  web.on('will-navigate', (event, url) => {
    if (!url.startsWith(origin)) { event.preventDefault(); shell.openExternal(url); }
  });

  // Closing the window or quitting asks first when the editor holds unsaved changes.
  let closing = false;
  win.on('close', async (event) => {
    if (closing) return;
    event.preventDefault();
    const dirty = await web.executeJavaScript("document.body.dataset.dirty === 'true'").catch(() => false);
    if (dirty) {
      const { response } = await dialog.showMessageBox(win, {
        type: 'warning', message: 'Discard unsaved changes?', detail: 'The piece in the editor has changes that are not saved.',
        buttons: ['Discard', 'Cancel'], defaultId: 1, cancelId: 1,
      });
      if (response === 1) return;
    }
    closing = true;
    win.close();
  });
  win.on('closed', () => { win = null; });
  win.loadURL(origin);
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.whenReady().then(async () => {
    if (!app.isPackaged) app.dock?.setIcon(path.join(__dirname, 'build', 'icon.png')); // the built app carries its icon itself
    await shellEnv();
    const port = await listen(require('./server').server); // loaded after shellEnv: it reads TOKA_TRACKS as it loads
    open(port);
  }).catch((e) => { dialog.showErrorBox('toka could not start', String(e?.stack || e)); app.quit(); });
}
