const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("evolveAPI", {
  createNewEvent: (name) => ipcRenderer.invoke("event:Add", name),
  getCurrentDBName: () => ipcRenderer.invoke("get:currentDBName"),
});
