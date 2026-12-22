const { app, BrowserWindow, ipcMain } = require("electron");
const {
  default: installExtension,
  REACT_DEVELOPER_TOOLS,
} = require("electron-devtools-installer");
const dataBase = require("better-sqlite3");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

// Vars and Consts
const dataPath = path.join(app.getPath("userData"), "Evolve");
fs.mkdirSync(dataPath, { recursive: true });
const eventsPath = path.join(dataPath, "events.json");
const statePath = path.join(dataPath, "state.json");
const dataBases = [];
let dataBaseNames = [];
let currentDB;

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
    id            INTEGER PRIMARY KEY,
    name          TEXT NOT NULL,
    currentTask   INTEGER
  );
    
  CREATE TABLE IF NOT EXISTS tasks(
  id            INTEGER PRIMARY KEY,
  placeId       INTEGER REFERENCES places(id) ON DELETE SET NULL,
  orgId         INTEGER REFERENCES orgs(id) ON DELETE SET NULL,
  status        INTEGER,
  volIdList     TEXT,
  time          TEXT
  );
    
  CREATE TABLE IF NOT EXISTS tokens(
  tokenName     TEXT NOT NULL,
  token         TEXT NOT NULL
  );
      `;

//preps
let insertTask;
let insertPlace;
let insertOrg;

let findPlaceByName;
let findOrgByName;

let findPlaceById;
let findOrgById;

let getAllTasks;

// FUNCTIONS
const getState = () => {
  try {
    if (!fs.existsSync(statePath)) {
      fs.writeFileSync(statePath, JSON.stringify({}, null, 2));
      console.log("The file is not available, Creating right now");
    }
    return JSON.parse(fs.readFileSync(statePath, "utf-8"));
  } catch (error) {
    console.error("Faied to read playerinfo: ", error);
    return {};
  }
};

const initializeDB = (db) => {
  db.exec(schema);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");

  insertTask =
    db.prepare(`INSERT INTO tasks (placeId, orgId, status, volIdList, time)
    VALUES (@placeId, @orgId, @status, @volIdList, @time)`);
  insertPlace = db.prepare(`INSERT INTO places (name)
    VALUES (?)`);
  insertOrg = db.prepare(`INSERT INTO orgs (name)
    VALUES (?)`);
  findPlaceByName = db.prepare(`SELECT * FROM places WHERE name = ?`);
  findOrgByName = db.prepare(`SELECT * FROM orgs WHERE name = ?`);
  findPlaceById = db.prepare(`SELECT * FROM places WHERE id = ?`);
  findOrgById = db.prepare(`SELECT * FROM orgs WHERE id = ?`);
  getAllTasks = db.prepare(`SELECT * FROM tasks`);
};

const getTasks = () => {
  const taskObj = getAllTasks.all();
  console.log("Tasks OBJ: ", taskObj);
  const alteredTaskObj = taskObj.map((task) => {
    const place = findPlaceById.get(task.placeId);
    const org = findOrgById.get(task.orgId);

    return {
      id: task.id,
      placeId: task.placeId,
      placeName: place?.name,
      orgId: task.orgId,
      orgName: org?.name,
      status: task.status,
      volIdList: task.volIdList,
      time: task.time,
    };
  });
  console.log("Altered Ver: ", alteredTaskObj);
  return alteredTaskObj;
};

// Get DB Names
try {
  const names = JSON.parse(fs.readFileSync(eventsPath, "utf-8"));
  if (Array.isArray(names)) {
    dataBaseNames = names;
  }
} catch (e) {
  if (e.code !== "ENOENT") throw e;
}

// Make database object for each database name
dataBaseNames.forEach((val) => {
  const db = new dataBase(path.join(dataPath, `${val}.db`));
  dataBases.push(db);
});

// DB initialization for each startup
const state = getState();
if (Number.isInteger(state.currentDB)) {
  currentDB = dataBases[state.currentDB];
  if (currentDB) {
    initializeDB(currentDB);
  }
  console.log("currentDB: ".currentDB);
  console.log("Initiliazed DB", currentDB);
}

ipcMain.handle("add:event", (event, name) => {
  // Gets JSON from events.json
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

  // Pushes event name to dataBase Names
  // Creates new db and pushes that to dataBases
  dataBaseNames.push(name);
  const db = new dataBase(path.join(dataPath, `${name}.db`));
  dataBases.push(db);

  // Writes the current DB index in state.json.
  // Writes the current db names in events.json.
  //initializes DB.
  const len = dataBaseNames.length - 1;
  fs.writeFileSync(statePath, JSON.stringify({ currentDB: len }, null, 2));
  fs.writeFileSync(eventsPath, JSON.stringify(dataBaseNames, null, 2));
  currentDB = dataBases[len];

  // intitialize DB
  initializeDB(db);

  // Generate random Base 16 eventToken for auth
  const eventToken = crypto.randomBytes(16).toString("hex");
  db.prepare("INSERT INTO tokens (tokenName, token) VALUES (?, ?)").run(
    "eventToken",
    eventToken,
  );

  // Generate random Base 16 eventToken for auth
  const orgToken = crypto.randomBytes(16).toString("hex");
  db.prepare("INSERT INTO tokens (tokenName, token) VALUES (?, ?)").run(
    "orgToken",
    orgToken,
  );
  return {
    msg: db ? "Event Created" : "Event Cannot be Created",
    success: db ? true : false,
    eventName: dataBaseNames[len],
  };
});

ipcMain.handle("get:currentDBName", () => {
  const state = getState();
  return dataBaseNames[state.currentDB];
});
ipcMain.handle("get:allTasks", () => {
  if (!currentDB) {
    return [];
  }
  return getTasks();
});

ipcMain.handle("add:task", (event, place, orgName) => {
  let placeId = findPlaceByName.get(place)?.id;
  let orgId = findOrgByName.get(orgName)?.id;
  const time = new Date().toISOString();
  if (!placeId) {
    const id = insertPlace.run(place);
    placeId = Number(id.lastInsertRowid);
  }
  if (!orgId) {
    const id = insertOrg.run(orgName);
    orgId = Number(id.lastInsertRowid);
  }

  insertTask.run({
    placeId: placeId,
    orgId: orgId,
    status: 0,
    volIdList: "[]",
    time: time,
  });

  return getTasks();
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
