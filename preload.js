const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('node', {
  list: (rel) => ipcRenderer.invoke('fs:list', rel),
  info: () => ipcRenderer.invoke('sys:info')
});
