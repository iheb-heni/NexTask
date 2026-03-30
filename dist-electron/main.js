"use strict";
Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
const electron = require("electron");
const node_url = require("node:url");
const path = require("node:path");
const fs = require("node:fs");
const Database = require("better-sqlite3");
var _documentCurrentScript = typeof document !== "undefined" ? document.currentScript : null;
function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS projects (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      name        TEXT    NOT NULL,
      description TEXT    DEFAULT '',
      color       TEXT    DEFAULT '#3b82f6',
      created_at  TEXT    DEFAULT (datetime('now')),
      updated_at  TEXT    DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id   INTEGER NOT NULL,
      title        TEXT    NOT NULL,
      description  TEXT    DEFAULT '',
      status       TEXT    DEFAULT 'todo'
                           CHECK(status IN ('todo','in_progress','paused','blocked','done')),
      priority     TEXT    DEFAULT 'medium'
                           CHECK(priority IN ('low','medium','high')),
      started_at   TEXT,
      ended_at     TEXT,
      total_time   INTEGER DEFAULT 0,
      created_at   TEXT    DEFAULT (datetime('now')),
      updated_at   TEXT    DEFAULT (datetime('now')),
      FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS subtasks (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id    INTEGER NOT NULL,
      title      TEXT    NOT NULL,
      completed  INTEGER DEFAULT 0,
      created_at TEXT    DEFAULT (datetime('now')),
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS comments (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      task_id    INTEGER NOT NULL,
      content    TEXT    NOT NULL,
      created_at TEXT    DEFAULT (datetime('now')),
      FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_tasks_project  ON tasks(project_id);
    CREATE INDEX IF NOT EXISTS idx_tasks_status   ON tasks(status);
    CREATE INDEX IF NOT EXISTS idx_subtasks_task  ON subtasks(task_id);
    CREATE INDEX IF NOT EXISTS idx_comments_task  ON comments(task_id);
  `);
}
function createProjectsDB(db) {
  const getAll = () => db.prepare(`
      SELECT
        p.*,
        COUNT(DISTINCT t.id)                                    AS task_count,
        SUM(CASE WHEN t.status = 'done'        THEN 1 ELSE 0 END) AS done_count,
        SUM(CASE WHEN t.status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress_count
      FROM projects p
      LEFT JOIN tasks t ON t.project_id = p.id
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `).all();
  const getById = (id) => db.prepare("SELECT * FROM projects WHERE id = ?").get(id);
  const create = (data) => {
    const result = db.prepare(`
      INSERT INTO projects (name, description, color)
      VALUES (@name, @description, @color)
    `).run({
      name: data.name,
      description: data.description || "",
      color: data.color || "#3b82f6"
    });
    return getById(result.lastInsertRowid);
  };
  const update = (id, data) => {
    db.prepare(`
      UPDATE projects
      SET name = @name, description = @description, color = @color,
          updated_at = datetime('now')
      WHERE id = @id
    `).run({ name: data.name, description: data.description, color: data.color, id });
    return getById(id);
  };
  const remove = (id) => {
    db.prepare("DELETE FROM projects WHERE id = ?").run(id);
    return { success: true };
  };
  const getStats = (id) => db.prepare(`
      SELECT
        COUNT(*)                                                AS total,
        SUM(CASE WHEN status = 'todo'        THEN 1 ELSE 0 END) AS todo,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress,
        SUM(CASE WHEN status = 'paused'      THEN 1 ELSE 0 END) AS paused,
        SUM(CASE WHEN status = 'blocked'     THEN 1 ELSE 0 END) AS blocked,
        SUM(CASE WHEN status = 'done'        THEN 1 ELSE 0 END) AS done,
        COALESCE(SUM(total_time), 0)                            AS total_time
      FROM tasks
      WHERE project_id = ?
    `).get(id);
  return { getAll, getById, create, update, delete: remove, getStats };
}
function createTasksDB(db) {
  const baseSelect = `
    SELECT
      t.*,
      COUNT(DISTINCT s.id)                                        AS subtask_count,
      SUM(CASE WHEN s.completed = 1 THEN 1 ELSE 0 END)           AS subtask_done,
      COUNT(DISTINCT c.id)                                        AS comment_count
    FROM tasks t
    LEFT JOIN subtasks s ON s.task_id = t.id
    LEFT JOIN comments c ON c.task_id = t.id
  `;
  const getByProject = (projectId) => db.prepare(`
      ${baseSelect}
      WHERE t.project_id = ?
      GROUP BY t.id
      ORDER BY
        CASE t.status
          WHEN 'in_progress' THEN 0
          WHEN 'todo'        THEN 1
          WHEN 'paused'      THEN 2
          WHEN 'blocked'     THEN 3
          WHEN 'done'        THEN 4
        END,
        CASE t.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,
        t.created_at DESC
    `).all(projectId);
  const getById = (id) => db.prepare(`
      ${baseSelect}
      WHERE t.id = ?
      GROUP BY t.id
    `).get(id);
  const create = (data) => {
    const result = db.prepare(`
      INSERT INTO tasks (project_id, title, description, status, priority)
      VALUES (@project_id, @title, @description, @status, @priority)
    `).run({
      project_id: data.project_id,
      title: data.title,
      description: data.description || "",
      status: data.status || "todo",
      priority: data.priority || "medium"
    });
    return getById(result.lastInsertRowid);
  };
  const update = (id, data) => {
    db.prepare(`
      UPDATE tasks
      SET title = @title, description = @description, priority = @priority,
          updated_at = datetime('now')
      WHERE id = @id
    `).run({ title: data.title, description: data.description, priority: data.priority, id });
    return getById(id);
  };
  const updateStatus = (id, newStatus) => {
    const task = db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);
    if (!task) return null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const nowMs = Date.now();
    const fields = { status: newStatus, id };
    if (newStatus === "in_progress") {
      fields.started_at = now;
    } else if (newStatus === "paused" || newStatus === "todo" || newStatus === "blocked") {
      if (task.started_at) {
        const elapsed = Math.floor((nowMs - new Date(task.started_at).getTime()) / 1e3);
        fields.total_time = (task.total_time || 0) + elapsed;
      }
      fields.started_at = null;
    } else if (newStatus === "done") {
      if (task.started_at) {
        const elapsed = Math.floor((nowMs - new Date(task.started_at).getTime()) / 1e3);
        fields.total_time = (task.total_time || 0) + elapsed;
      }
      fields.ended_at = now;
      fields.started_at = null;
    }
    const setClauses = ["status = @status", "updated_at = datetime('now')"];
    if ("started_at" in fields) setClauses.push("started_at = @started_at");
    if ("ended_at" in fields) setClauses.push("ended_at = @ended_at");
    if ("total_time" in fields) setClauses.push("total_time = @total_time");
    db.prepare(`UPDATE tasks SET ${setClauses.join(", ")} WHERE id = @id`).run(fields);
    return getById(id);
  };
  const remove = (id) => {
    db.prepare("DELETE FROM tasks WHERE id = ?").run(id);
    return { success: true };
  };
  return { getByProject, getById, create, update, updateStatus, delete: remove };
}
function createSubtasksDB(db) {
  const getById = (id) => db.prepare("SELECT * FROM subtasks WHERE id = ?").get(id);
  const getByTask = (taskId) => db.prepare("SELECT * FROM subtasks WHERE task_id = ? ORDER BY created_at ASC").all(taskId);
  const create = (data) => {
    const result = db.prepare(
      "INSERT INTO subtasks (task_id, title) VALUES (@task_id, @title)"
    ).run({ task_id: data.task_id, title: data.title });
    return getById(result.lastInsertRowid);
  };
  const update = (id, data) => {
    db.prepare("UPDATE subtasks SET title = ? WHERE id = ?").run(data.title, id);
    return getById(id);
  };
  const toggle = (id) => {
    const sub = getById(id);
    if (!sub) return null;
    db.prepare("UPDATE subtasks SET completed = ? WHERE id = ?").run(sub.completed ? 0 : 1, id);
    return getById(id);
  };
  const remove = (id) => {
    db.prepare("DELETE FROM subtasks WHERE id = ?").run(id);
    return { success: true };
  };
  return { getByTask, getById, create, update, toggle, delete: remove };
}
function createCommentsDB(db) {
  const getById = (id) => db.prepare("SELECT * FROM comments WHERE id = ?").get(id);
  const getByTask = (taskId) => db.prepare("SELECT * FROM comments WHERE task_id = ? ORDER BY created_at ASC").all(taskId);
  const create = (data) => {
    const result = db.prepare(
      "INSERT INTO comments (task_id, content) VALUES (@task_id, @content)"
    ).run({ task_id: data.task_id, content: data.content });
    return getById(result.lastInsertRowid);
  };
  const remove = (id) => {
    db.prepare("DELETE FROM comments WHERE id = ?").run(id);
    return { success: true };
  };
  return { getByTask, getById, create, delete: remove };
}
function initDatabase(dbPath) {
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  initSchema(db);
  const projectsDB2 = createProjectsDB(db);
  const tasksDB2 = createTasksDB(db);
  const subtasksDB2 = createSubtasksDB(db);
  const commentsDB2 = createCommentsDB(db);
  const { c } = db.prepare("SELECT COUNT(*) AS c FROM projects").get();
  if (c === 0) seedData({ projectsDB: projectsDB2, tasksDB: tasksDB2, subtasksDB: subtasksDB2, commentsDB: commentsDB2 });
  return { db, projectsDB: projectsDB2, tasksDB: tasksDB2, subtasksDB: subtasksDB2, commentsDB: commentsDB2 };
}
function seedData({ projectsDB: projectsDB2, tasksDB: tasksDB2, subtasksDB: subtasksDB2, commentsDB: commentsDB2 }) {
  const p1 = projectsDB2.create({
    name: "NexTask Development",
    description: "Building the NexTask desktop app",
    color: "#3b82f6"
  });
  const t1 = tasksDB2.create({
    project_id: p1.id,
    title: "Set up project structure",
    description: "Initialize Electron + Vue 3 project with Vite, configure vite.config.js and electron-builder.",
    status: "todo",
    priority: "high"
  });
  tasksDB2.updateStatus(t1.id, "in_progress");
  tasksDB2.updateStatus(t1.id, "done");
  const t2 = tasksDB2.create({
    project_id: p1.id,
    title: "Implement SQLite database layer",
    description: "Set up better-sqlite3, define schema, and create CRUD operations for all entities.",
    status: "todo",
    priority: "high"
  });
  tasksDB2.updateStatus(t2.id, "in_progress");
  subtasksDB2.create({ task_id: t2.id, title: "Define schema (projects, tasks, subtasks, comments)" });
  subtasksDB2.create({ task_id: t2.id, title: "Implement projects queries" });
  subtasksDB2.create({ task_id: t2.id, title: "Implement tasks queries with time tracking" });
  subtasksDB2.create({ task_id: t2.id, title: "Implement subtasks & comments queries" });
  commentsDB2.create({ task_id: t2.id, content: "Using better-sqlite3 for synchronous access — no async complexity in the main process." });
  const t3 = tasksDB2.create({
    project_id: p1.id,
    title: "Build Vue UI components",
    description: "Create Sidebar, Kanban board, TaskCard, TaskDetail panel, and modals.",
    status: "todo",
    priority: "medium"
  });
  subtasksDB2.create({ task_id: t3.id, title: "Sidebar with project list" });
  subtasksDB2.create({ task_id: t3.id, title: "Kanban board layout" });
  subtasksDB2.create({ task_id: t3.id, title: "Task detail panel" });
  subtasksDB2.create({ task_id: t3.id, title: "Create/edit modals" });
  tasksDB2.create({
    project_id: p1.id,
    title: "Add keyboard shortcuts",
    description: "Ctrl+N for new task, Ctrl+Shift+P for new project, Esc to close panels.",
    status: "todo",
    priority: "low"
  });
  tasksDB2.create({
    project_id: p1.id,
    title: "Write README and setup docs",
    description: "Document installation, development, and build instructions.",
    status: "blocked",
    priority: "low"
  });
  const p2 = projectsDB2.create({
    name: "Personal Tasks",
    description: "Personal todos and reminders",
    color: "#10b981"
  });
  tasksDB2.create({
    project_id: p2.id,
    title: "Review Electron security best practices",
    description: "Read through the Electron security documentation and apply recommendations.",
    status: "todo",
    priority: "medium"
  });
  const t6 = tasksDB2.create({
    project_id: p2.id,
    title: "Weekly planning session",
    description: "Plan tasks for the upcoming week and review progress from last week.",
    status: "todo",
    priority: "medium"
  });
  tasksDB2.updateStatus(t6.id, "in_progress");
  tasksDB2.updateStatus(t6.id, "paused");
}
const __dirname$1 = path.dirname(node_url.fileURLToPath(typeof document === "undefined" ? require("url").pathToFileURL(__filename).href : _documentCurrentScript && _documentCurrentScript.tagName.toUpperCase() === "SCRIPT" && _documentCurrentScript.src || new URL("main.js", document.baseURI).href));
process.env.APP_ROOT = path.join(__dirname$1, "..");
const VITE_DEV_SERVER_URL = process.env["VITE_DEV_SERVER_URL"];
const MAIN_DIST = path.join(process.env.APP_ROOT, "dist-electron");
const RENDERER_DIST = path.join(process.env.APP_ROOT, "dist");
process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL ? path.join(process.env.APP_ROOT, "public") : RENDERER_DIST;
let win;
let projectsDB, tasksDB, subtasksDB, commentsDB;
function setupDatabase() {
  const dbPath = electron.app.isPackaged ? path.join(electron.app.getPath("userData"), "nextask.db") : path.join(process.cwd(), "nextask.db");
  const result = initDatabase(dbPath);
  projectsDB = result.projectsDB;
  tasksDB = result.tasksDB;
  subtasksDB = result.subtasksDB;
  commentsDB = result.commentsDB;
}
function createWindow() {
  win = new electron.BrowserWindow({
    width: 1400,
    height: 860,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: "#0f0f14",
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "default",
    frame: process.platform !== "darwin",
    webPreferences: {
      preload: path.join(__dirname$1, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    electron.shell.openExternal(url);
    return { action: "deny" };
  });
  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL);
    win.webContents.openDevTools();
  } else {
    win.loadFile(path.join(RENDERER_DIST, "index.html"));
  }
}
function setupIpcHandlers() {
  electron.ipcMain.handle("projects:getAll", () => projectsDB.getAll());
  electron.ipcMain.handle("projects:create", (_, data) => projectsDB.create(data));
  electron.ipcMain.handle("projects:update", (_, id, data) => projectsDB.update(id, data));
  electron.ipcMain.handle("projects:delete", (_, id) => projectsDB.delete(id));
  electron.ipcMain.handle("projects:getStats", (_, id) => projectsDB.getStats(id));
  electron.ipcMain.handle("tasks:getByProject", (_, projectId) => tasksDB.getByProject(projectId));
  electron.ipcMain.handle("tasks:getById", (_, id) => tasksDB.getById(id));
  electron.ipcMain.handle("tasks:create", (_, data) => tasksDB.create(data));
  electron.ipcMain.handle("tasks:update", (_, id, data) => tasksDB.update(id, data));
  electron.ipcMain.handle("tasks:delete", (_, id) => tasksDB.delete(id));
  electron.ipcMain.handle("tasks:updateStatus", (_, id, status) => tasksDB.updateStatus(id, status));
  electron.ipcMain.handle("subtasks:getByTask", (_, taskId) => subtasksDB.getByTask(taskId));
  electron.ipcMain.handle("subtasks:create", (_, data) => subtasksDB.create(data));
  electron.ipcMain.handle("subtasks:update", (_, id, data) => subtasksDB.update(id, data));
  electron.ipcMain.handle("subtasks:delete", (_, id) => subtasksDB.delete(id));
  electron.ipcMain.handle("subtasks:toggle", (_, id) => subtasksDB.toggle(id));
  electron.ipcMain.handle("comments:getByTask", (_, taskId) => commentsDB.getByTask(taskId));
  electron.ipcMain.handle("comments:create", (_, data) => commentsDB.create(data));
  electron.ipcMain.handle("comments:delete", (_, id) => commentsDB.delete(id));
  electron.ipcMain.handle("app:showNotification", (_, title, body) => {
    if (electron.Notification.isSupported()) new electron.Notification({ title, body }).show();
  });
  electron.ipcMain.handle("app:exportData", async () => {
    const { canceled, filePath } = await electron.dialog.showSaveDialog(win, {
      title: "Export NexTask Data",
      defaultPath: `nextask-export-${Date.now()}.json`,
      filters: [{ name: "JSON Files", extensions: ["json"] }]
    });
    if (canceled || !filePath) return { success: false };
    const projects = projectsDB.getAll();
    const exportData = {
      version: "1.0.0",
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      projects: projects.map((p) => ({
        ...p,
        tasks: tasksDB.getByProject(p.id).map((t) => ({
          ...t,
          subtasks: subtasksDB.getByTask(t.id),
          comments: commentsDB.getByTask(t.id)
        }))
      }))
    };
    fs.writeFileSync(filePath, JSON.stringify(exportData, null, 2), "utf-8");
    return { success: true, filePath };
  });
  electron.ipcMain.handle("app:importData", async () => {
    const { canceled, filePaths } = await electron.dialog.showOpenDialog(win, {
      title: "Import NexTask Data",
      filters: [{ name: "JSON Files", extensions: ["json"] }],
      properties: ["openFile"]
    });
    if (canceled || !filePaths.length) return { success: false };
    try {
      const raw = fs.readFileSync(filePaths[0], "utf-8");
      const data = JSON.parse(raw);
      for (const project of data.projects || []) {
        const { tasks, ...pd } = project;
        const np = projectsDB.create({ name: pd.name, description: pd.description || "", color: pd.color || "#3b82f6" });
        for (const task of tasks || []) {
          const { subtasks, comments, ...td } = task;
          const nt = tasksDB.create({ project_id: np.id, title: td.title, description: td.description || "", status: "todo", priority: td.priority || "medium" });
          for (const s of subtasks || []) subtasksDB.create({ task_id: nt.id, title: s.title });
          for (const c of comments || []) commentsDB.create({ task_id: nt.id, content: c.content });
        }
      }
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  });
}
electron.app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    electron.app.quit();
    win = null;
  }
});
electron.app.on("activate", () => {
  if (electron.BrowserWindow.getAllWindows().length === 0) createWindow();
});
electron.app.on("will-quit", () => electron.globalShortcut.unregisterAll());
electron.app.whenReady().then(() => {
  setupDatabase();
  setupIpcHandlers();
  createWindow();
  electron.globalShortcut.register("CommandOrControl+N", () => win == null ? void 0 : win.webContents.send("shortcut:new-task"));
  electron.globalShortcut.register("CommandOrControl+Shift+P", () => win == null ? void 0 : win.webContents.send("shortcut:new-project"));
  electron.globalShortcut.register("Escape", () => win == null ? void 0 : win.webContents.send("shortcut:escape"));
});
exports.MAIN_DIST = MAIN_DIST;
exports.RENDERER_DIST = RENDERER_DIST;
exports.VITE_DEV_SERVER_URL = VITE_DEV_SERVER_URL;
