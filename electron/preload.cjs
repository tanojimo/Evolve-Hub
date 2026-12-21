const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("evolveAPI", {
  createNewEvent: (name) => ipcRenderer.invoke("add:event", name),
  getCurrentDBName: () => ipcRenderer.invoke("get:currentDBName"),
  addTask: (place, orgName) => ipcRenderer.invoke("add:task", place, orgName),
});
