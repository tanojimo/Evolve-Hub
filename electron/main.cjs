const { app, BrowserWindow, ipcMain } = require("electron");
const {
  default: installExtension,
  REACT_DEVELOPER_TOOLS,
} = require("electron-devtools-installer");
const dataBase = require("better-sqlite3");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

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
  const db = new dataBase(path.join(dataPath, `${val}.db`));
  dataBases.push(db);
});

console.log("Datapath: ", typeof dataPath);
console.log("Eventspath: ", eventsPath);
console.log("Statepath: ", statePath);
console.log("DB names", dataBaseNames);
console.log("DB: ", dataBases);

ipcMain.handle("event:Add", (event, name) => {
  try {
    const names = JSON.parse(fs.readFileSync(eventsPath, "utf-8"));
    if (Array.isArray(names)) {
      dataBaseNames = names;
    }
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
  }
  if (dataBaseNames.includes(name)) {
    return {
      msg: "Another event by this name already exists",
      success: false,
    };
  }
  dataBaseNames.push(name);
  console.log("AHHH: ", dataBaseNames);
  fs.writeFileSync(eventsPath, JSON.stringify(dataBaseNames, null, 2));

  const db = new dataBase(path.join(dataPath, `${name}.db`));
  dataBases.push(db);

  const schema = `
  CREATE TABLE IF NOT EXISTS places(
    id     INTEGER PRIMARY KEY,
    name   TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS orgs(
    id     INTEGER PRIMARY KEY,
    name   TEXT
  );

  CREATE TABLE IF NOT EXISTS vols(
    id     INTEGER PRIMARY KEY,
    name   TEXT NOT NULL
  );
    
  CREATE TABLE IF NOT EXISTS tasks(
  id            INTEGER PRIMARY KEY,
  placeId       INTEGER REFERENCES places(id) ON DELETE SET NULL,
  orgId         INTEGER REFERENCES orgs(id) ON DELETE SET NULL,
  status        TEXT NOT NULL,
  volIdList     TEXT,
  Time          TEXT
  );
    
  CREATE TABLE IF NOT EXISTS tokens(
  tokenName     TEXT NOT NULL,
  token         INTEGER NOT NULL
  );
      `;
  db.exec(schema);

  const eventToken = crypto.randomBytes(16).toString("hex");
  db.prepare("INSERT INTO tokens (tokenName, token) VALUES (?, ?)").run(
    "eventToken",
    eventToken,
  );
  const orgToken = crypto.randomBytes(16).toString("hex");
  db.prepare("INSERT INTO tokens (tokenName, token) VALUES (?, ?)").run(
    "orgToken",
    orgToken,
  );
  return {
    msg: db ? "Event Created" : "Event Cannot be Created",
    success: db ? true : false,
  };
});

app.whenReady().then(() => {
  installExtension(REACT_DEVELOPER_TOOLS)
    .then((ext) => console.log(`Added Extension: ${ext.name}`))
    .catch((err) => console.log("An error occurred: ", err));
  const win = new BrowserWindow({
    autoHideMenuBar: true,
    width: 1000,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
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
