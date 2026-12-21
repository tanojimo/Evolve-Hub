const { app, BrowserWindow, ipcMain } = require("electron");
const dataBase = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

const dataPath = path.join(app.getPath("userData"), "Evolve");
fs.mkdirSync(dataPath, { recursive: true });
const eventsPath = path.join(dataPath, "events.json");
const statePath = path.join(dataPath, "state.json");
const dataBases = [];
let dataBaseNames = [];

// Get DB Names
try {
  const names = JSON.parse(fs.readFileSync(eventsPath, "utf-8"));
  if (Array.isArray(names)) {
    dataBaseNames = names;
  }
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}

dataBaseNames.forEach((val) => {
  const db = new dataBase(path.join(dataPath, val));
  dataBases.push(db);
});

console.log("Datapath: ", dataPath);
console.log("Eventspath: ", eventsPath);
console.log("Statepath: ", statePath);
console.log("DB names", dataBaseNames);
console.log("DB: ", dataBases);

ipcMain.handle("event:Add", (name) => {
  let success;
  try {
    const names = JSON.parse(fs.readFileSync(eventsPath, "utf-8"));
    if (Array.isArray(names)) {
      dataBaseNames = names;
    }
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  dataBaseNames.push(name);
  fs.writeFileSync(eventsPath, JSON.stringify(dataBaseNames, null, 2));

  const db = new dataBase(path.join(dataPath, name));
  success = db ? true : false;
  dataBases.push(db);
  return success;
});

app.whenReady().then(() => {
  const win = new BrowserWindow({
    autoHideMenuBar: true,
    width: 1000,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, preload.js),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });
  const devUrl = process.env.VITE_DEV_SERVER_URL?.trim();
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, "../index.html"));
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
