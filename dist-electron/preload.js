"use strict";
const electron = require("electron");
electron.contextBridge.exposeInMainWorld("electronAPI", {
  // ─── Projects ───────────────────────────────────────────────────────────────
  projects: {
    getAll: () => electron.ipcRenderer.invoke("projects:getAll"),
    create: (data) => electron.ipcRenderer.invoke("projects:create", data),
    update: (id, data) => electron.ipcRenderer.invoke("projects:update", id, data),
    delete: (id) => electron.ipcRenderer.invoke("projects:delete", id),
    getStats: (id) => electron.ipcRenderer.invoke("projects:getStats", id)
  },
  // ─── Tasks ──────────────────────────────────────────────────────────────────
  tasks: {
    getByProject: (projectId) => electron.ipcRenderer.invoke("tasks:getByProject", projectId),
    getById: (id) => electron.ipcRenderer.invoke("tasks:getById", id),
    create: (data) => electron.ipcRenderer.invoke("tasks:create", data),
    update: (id, data) => electron.ipcRenderer.invoke("tasks:update", id, data),
    delete: (id) => electron.ipcRenderer.invoke("tasks:delete", id),
    updateStatus: (id, status) => electron.ipcRenderer.invoke("tasks:updateStatus", id, status)
  },
  // ─── Subtasks ────────────────────────────────────────────────────────────────
  subtasks: {
    getByTask: (taskId) => electron.ipcRenderer.invoke("subtasks:getByTask", taskId),
    create: (data) => electron.ipcRenderer.invoke("subtasks:create", data),
    update: (id, data) => electron.ipcRenderer.invoke("subtasks:update", id, data),
    delete: (id) => electron.ipcRenderer.invoke("subtasks:delete", id),
    toggle: (id) => electron.ipcRenderer.invoke("subtasks:toggle", id)
  },
  // ─── Comments ────────────────────────────────────────────────────────────────
  comments: {
    getByTask: (taskId) => electron.ipcRenderer.invoke("comments:getByTask", taskId),
    create: (data) => electron.ipcRenderer.invoke("comments:create", data),
    delete: (id) => electron.ipcRenderer.invoke("comments:delete", id)
  },
  // ─── App ─────────────────────────────────────────────────────────────────────
  app: {
    showNotification: (title, body) => electron.ipcRenderer.invoke("app:showNotification", title, body),
    exportData: () => electron.ipcRenderer.invoke("app:exportData"),
    importData: () => electron.ipcRenderer.invoke("app:importData")
  },
  // ─── Event bridge ────────────────────────────────────────────────────────────
  on: (channel, callback) => {
    const validChannels = [
      "main-process-message",
      "shortcut:new-task",
      "shortcut:new-project",
      "shortcut:escape"
    ];
    if (validChannels.includes(channel)) {
      electron.ipcRenderer.on(channel, (_, ...args) => callback(...args));
    }
  },
  off: (channel, callback) => {
    electron.ipcRenderer.removeListener(channel, callback);
  }
});
