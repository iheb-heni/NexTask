import { app, BrowserWindow, ipcMain, Notification, globalShortcut, dialog, shell } from 'electron'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import fs from 'node:fs'
import { initDatabase } from './database/index.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

process.env.APP_ROOT = path.join(__dirname, '..')

export const VITE_DEV_SERVER_URL = process.env['VITE_DEV_SERVER_URL']
export const MAIN_DIST = path.join(process.env.APP_ROOT, 'dist-electron')
export const RENDERER_DIST = path.join(process.env.APP_ROOT, 'dist')

process.env.VITE_PUBLIC = VITE_DEV_SERVER_URL
  ? path.join(process.env.APP_ROOT, 'public')
  : RENDERER_DIST

let win
let projectsDB, tasksDB, subtasksDB, commentsDB

function setupDatabase() {
  const dbPath = app.isPackaged
    ? path.join(app.getPath('userData'), 'nextask.db')
    : path.join(process.cwd(), 'nextask.db')

  const result = initDatabase(dbPath)
  projectsDB = result.projectsDB
  tasksDB    = result.tasksDB
  subtasksDB = result.subtasksDB
  commentsDB = result.commentsDB
}

function createWindow() {
  win = new BrowserWindow({
    width: 1400,
    height: 860,
    minWidth: 960,
    minHeight: 600,
    backgroundColor: '#0f0f14',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    frame: process.platform !== 'darwin',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
    },
  })

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })

  if (VITE_DEV_SERVER_URL) {
    win.loadURL(VITE_DEV_SERVER_URL)
    win.webContents.openDevTools()
  } else {
    win.loadFile(path.join(RENDERER_DIST, 'index.html'))
  }
}

function setupIpcHandlers() {
  // ─── Projects ──────────────────────────────────────────────────────────────
  ipcMain.handle('projects:getAll',   () => projectsDB.getAll())
  ipcMain.handle('projects:create',   (_, data) => projectsDB.create(data))
  ipcMain.handle('projects:update',   (_, id, data) => projectsDB.update(id, data))
  ipcMain.handle('projects:delete',   (_, id) => projectsDB.delete(id))
  ipcMain.handle('projects:getStats', (_, id) => projectsDB.getStats(id))

  // ─── Tasks ─────────────────────────────────────────────────────────────────
  ipcMain.handle('tasks:getByProject', (_, projectId) => tasksDB.getByProject(projectId))
  ipcMain.handle('tasks:getById',      (_, id) => tasksDB.getById(id))
  ipcMain.handle('tasks:create',       (_, data) => tasksDB.create(data))
  ipcMain.handle('tasks:update',       (_, id, data) => tasksDB.update(id, data))
  ipcMain.handle('tasks:delete',       (_, id) => tasksDB.delete(id))
  ipcMain.handle('tasks:updateStatus', (_, id, status) => tasksDB.updateStatus(id, status))

  // ─── Subtasks ───────────────────────────────────────────────────────────────
  ipcMain.handle('subtasks:getByTask', (_, taskId) => subtasksDB.getByTask(taskId))
  ipcMain.handle('subtasks:create',    (_, data) => subtasksDB.create(data))
  ipcMain.handle('subtasks:update',    (_, id, data) => subtasksDB.update(id, data))
  ipcMain.handle('subtasks:delete',    (_, id) => subtasksDB.delete(id))
  ipcMain.handle('subtasks:toggle',    (_, id) => subtasksDB.toggle(id))

  // ─── Comments ───────────────────────────────────────────────────────────────
  ipcMain.handle('comments:getByTask', (_, taskId) => commentsDB.getByTask(taskId))
  ipcMain.handle('comments:create',    (_, data) => commentsDB.create(data))
  ipcMain.handle('comments:delete',    (_, id) => commentsDB.delete(id))

  // ─── App utilities ──────────────────────────────────────────────────────────
  ipcMain.handle('app:showNotification', (_, title, body) => {
    if (Notification.isSupported()) new Notification({ title, body }).show()
  })

  ipcMain.handle('app:exportData', async () => {
    const { canceled, filePath } = await dialog.showSaveDialog(win, {
      title: 'Export NexTask Data',
      defaultPath: `nextask-export-${Date.now()}.json`,
      filters: [{ name: 'JSON Files', extensions: ['json'] }],
    })
    if (canceled || !filePath) return { success: false }

    const projects = projectsDB.getAll()
    const exportData = {
      version: '1.0.0',
      exportedAt: new Date().toISOString(),
      projects: projects.map(p => ({
        ...p,
        tasks: tasksDB.getByProject(p.id).map(t => ({
          ...t,
          subtasks: subtasksDB.getByTask(t.id),
          comments: commentsDB.getByTask(t.id),
        })),
      })),
    }
    fs.writeFileSync(filePath, JSON.stringify(exportData, null, 2), 'utf-8')
    return { success: true, filePath }
  })

  ipcMain.handle('app:importData', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(win, {
      title: 'Import NexTask Data',
      filters: [{ name: 'JSON Files', extensions: ['json'] }],
      properties: ['openFile'],
    })
    if (canceled || !filePaths.length) return { success: false }
    try {
      const raw  = fs.readFileSync(filePaths[0], 'utf-8')
      const data = JSON.parse(raw)
      for (const project of data.projects || []) {
        const { tasks, ...pd } = project
        const np = projectsDB.create({ name: pd.name, description: pd.description || '', color: pd.color || '#3b82f6' })
        for (const task of tasks || []) {
          const { subtasks, comments, ...td } = task
          const nt = tasksDB.create({ project_id: np.id, title: td.title, description: td.description || '', status: 'todo', priority: td.priority || 'medium' })
          for (const s of subtasks || []) subtasksDB.create({ task_id: nt.id, title: s.title })
          for (const c of comments  || []) commentsDB.create({ task_id: nt.id, content: c.content })
        }
      }
      return { success: true }
    } catch (err) {
      return { success: false, error: err.message }
    }
  })
}

// ─── App lifecycle ────────────────────────────────────────────────────────────
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') { app.quit(); win = null }
})
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})
app.on('will-quit', () => globalShortcut.unregisterAll())

app.whenReady().then(() => {
  setupDatabase()
  setupIpcHandlers()
  createWindow()

  globalShortcut.register('CommandOrControl+N',       () => win?.webContents.send('shortcut:new-task'))
  globalShortcut.register('CommandOrControl+Shift+P', () => win?.webContents.send('shortcut:new-project'))
  globalShortcut.register('Escape',                   () => win?.webContents.send('shortcut:escape'))
})
