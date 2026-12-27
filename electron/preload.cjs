const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('quest', {
  ime: (on) => ipcRenderer.invoke('quest:ime', on),
  backup: (op) => ipcRenderer.invoke('quest:backup', op),
  bookmark: (value) => ipcRenderer.invoke('quest:bookmark', value),
  rate: (value) => ipcRenderer.invoke('quest:rate', value),
  batch: (value) => ipcRenderer.invoke('quest:batch', value),
  read: () => ipcRenderer.invoke('quest:read'),
  save: (prefs) => ipcRenderer.invoke('quest:save', prefs),
  record: (attempt) => ipcRenderer.invoke('quest:record', attempt),
  timeout: (score) => ipcRenderer.invoke('quest:timeout', score),
})
