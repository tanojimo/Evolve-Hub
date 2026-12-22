const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("evolveAPI", {
  createNewEvent: (name) => ipcRenderer.invoke("add:event", name),
  addTask: (place, orgName) => ipcRenderer.invoke("add:task", place, orgName),
  getCurrentDBName: () => ipcRenderer.invoke("get:currentDBName"),
  getAllTasks: () => ipcRenderer.invoke("get:allTasks"),
});
