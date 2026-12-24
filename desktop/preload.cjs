const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kinRelayDesktop', {
  platform: process.platform,
  notify: (title, body) => ipcRenderer.send('kinrelay:notify', { title, body })
});
