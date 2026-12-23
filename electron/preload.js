const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('koNative', {
  isElectron: true,
  platform: process.platform,
  arch: process.arch,
  minimize: () => ipcRenderer.invoke('ko:win-minimize'),
  toggleMaximize: () => ipcRenderer.invoke('ko:win-toggle-maximize'),
  close: () => ipcRenderer.invoke('ko:win-close'),
  openExternal: (url) => ipcRenderer.invoke('ko:open-external', url),
  getInfo: () => ipcRenderer.invoke('ko:get-info'),
  storageGet: (key) => ipcRenderer.sendSync('ko:storage-get', String(key)),
  storageSet: (key, value) => ipcRenderer.send('ko:storage-set', String(key), String(value)),
  storageRemove: (key) => ipcRenderer.send('ko:storage-remove', String(key)),
  onWindowState: (cb) => {
    if (typeof cb === 'function') {
      ipcRenderer.on('ko:window-state', (_e, state) => cb(state))
    }
  },
  onMenuAction: (cb) => {
    if (typeof cb === 'function') {
      ipcRenderer.on('ko:menu-action', (_e, action) => cb(action))
    }
  }
})
