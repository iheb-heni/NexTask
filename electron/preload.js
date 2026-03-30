import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // ─── Projects ───────────────────────────────────────────────────────────────
  projects: {
    getAll: () => ipcRenderer.invoke('projects:getAll'),
    create: (data) => ipcRenderer.invoke('projects:create', data),
    update: (id, data) => ipcRenderer.invoke('projects:update', id, data),
    delete: (id) => ipcRenderer.invoke('projects:delete', id),
    getStats: (id) => ipcRenderer.invoke('projects:getStats', id),
  },

  // ─── Tasks ──────────────────────────────────────────────────────────────────
  tasks: {
    getByProject: (projectId) => ipcRenderer.invoke('tasks:getByProject', projectId),
    getById: (id) => ipcRenderer.invoke('tasks:getById', id),
    create: (data) => ipcRenderer.invoke('tasks:create', data),
    update: (id, data) => ipcRenderer.invoke('tasks:update', id, data),
    delete: (id) => ipcRenderer.invoke('tasks:delete', id),
    updateStatus: (id, status) => ipcRenderer.invoke('tasks:updateStatus', id, status),
  },

  // ─── Subtasks ────────────────────────────────────────────────────────────────
  subtasks: {
    getByTask: (taskId) => ipcRenderer.invoke('subtasks:getByTask', taskId),
    create: (data) => ipcRenderer.invoke('subtasks:create', data),
    update: (id, data) => ipcRenderer.invoke('subtasks:update', id, data),
    delete: (id) => ipcRenderer.invoke('subtasks:delete', id),
    toggle: (id) => ipcRenderer.invoke('subtasks:toggle', id),
  },

  // ─── Comments ────────────────────────────────────────────────────────────────
  comments: {
    getByTask: (taskId) => ipcRenderer.invoke('comments:getByTask', taskId),
    create: (data) => ipcRenderer.invoke('comments:create', data),
    delete: (id) => ipcRenderer.invoke('comments:delete', id),
  },

  // ─── App ─────────────────────────────────────────────────────────────────────
  app: {
    showNotification: (title, body) => ipcRenderer.invoke('app:showNotification', title, body),
    exportData: () => ipcRenderer.invoke('app:exportData'),
    importData: () => ipcRenderer.invoke('app:importData'),
  },

  // ─── Event bridge ────────────────────────────────────────────────────────────
  on: (channel, callback) => {
    const validChannels = [
      'main-process-message',
      'shortcut:new-task',
      'shortcut:new-project',
      'shortcut:escape',
    ]
    if (validChannels.includes(channel)) {
      ipcRenderer.on(channel, (_, ...args) => callback(...args))
    }
  },
  off: (channel, callback) => {
    ipcRenderer.removeListener(channel, callback)
  },
})
