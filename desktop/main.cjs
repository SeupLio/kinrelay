const { app, BrowserWindow, Notification, ipcMain } = require('electron');
const path = require('node:path');
const { spawn } = require('node:child_process');

const PORT = process.env.PORT || 3088;
let serverProc = null;
let mainWindow = null;

function ensureBackendRunning() {
  const serverEntry = path.resolve(__dirname, '../server/src/index.mjs');
  serverProc = spawn(process.execPath, [serverEntry], {
    env: { ...process.env, PORT: String(PORT) },
    stdio: 'inherit'
  });
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1380,
    height: 880,
    minWidth: 1024,
    minHeight: 700,
    title: '亲声替班 · KinRelay（跨平台银发守护看板）',
    backgroundColor: '#FAF6EE',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  // Load local KinRelay server (Child Dashboard / Split Demo Studio)
  const targetUrl = process.env.KINRELAY_URL || `http://127.0.0.1:${PORT}/?mode=demo`;
  setTimeout(() => {
    mainWindow.loadURL(targetUrl);
  }, 900);
}

ipcMain.on('kinrelay:notify', (_event, { title, body }) => {
  if (Notification.isSupported()) {
    new Notification({ title, body, urgency: 'critical' }).show();
  }
});

app.whenReady().then(() => {
  ensureBackendRunning();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (serverProc) {
    serverProc.kill();
    serverProc = null;
  }
  if (process.platform !== 'darwin') app.quit();
});
