const { app, BrowserWindow, ipcMain, Menu, screen } = require('electron');
const path = require('path');
const os = require('os');
const fs = require('fs');

const RATIO = 390 / 844;

function createWindow() {
  Menu.setApplicationMenu(null);
  // Size the window to fit the screen it opens on (fixes phone being too tall for small displays)
  const area = screen.getPrimaryDisplay().workAreaSize;
  const h = Math.max(563, Math.min(844, Math.floor(area.height * 0.92)));
  const w = Math.round(h * RATIO);
  const win = new BrowserWindow({
    width: w, height: h, useContentSize: true, minWidth: 260, minHeight: 563,
    title: 'Pebble OS', backgroundColor: '#000000',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, webviewTag: true }
  });
  // Keep the phone's proportions when the window is resized
  const [fw, fh] = win.getSize(), [cw, ch] = win.getContentSize();
  win.setAspectRatio(RATIO, { width: fw - cw, height: fh - ch });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
}

// Browser app: links that try to open a new window load inside the same page instead
app.on('web-contents-created', (_e, contents) => {
  if (contents.getType() === 'webview') {
    contents.setWindowOpenHandler(({ url }) => { contents.loadURL(url); return { action: 'deny' }; });
  }
});

// Files app: read-only listing of a folder inside the user's home directory
ipcMain.handle('fs:list', (_e, rel = '') => {
  const home = os.homedir();
  const target = path.resolve(home, rel);
  if (!target.startsWith(home)) return { error: 'Outside home folder', path: '', items: [] };
  try {
    const items = fs.readdirSync(target, { withFileTypes: true })
      .filter(d => !d.name.startsWith('.'))
      .map(d => ({ name: d.name, dir: d.isDirectory() }))
      .sort((a, b) => b.dir - a.dir || a.name.localeCompare(b.name));
    return { path: path.relative(home, target), items };
  } catch (err) { return { error: err.code || 'Cannot open folder', path: rel, items: [] }; }
});

ipcMain.handle('sys:info', () => ({
  node: process.versions.node, electron: process.versions.electron,
  chrome: process.versions.chrome, platform: `${os.type()} ${os.release()}`,
  cpus: os.cpus().length, memGB: (os.totalmem() / 1e9).toFixed(1)
}));

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
