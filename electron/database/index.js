import Database from 'better-sqlite3'
import { initSchema } from './schema.js'
import { createProjectsDB } from './projects.js'
import { createTasksDB } from './tasks.js'
import { createSubtasksDB } from './subtasks.js'
import { createCommentsDB } from './comments.js'

export function initDatabase(dbPath) {
  const db = new Database(dbPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')

  initSchema(db)

  const projectsDB = createProjectsDB(db)
  const tasksDB    = createTasksDB(db)
  const subtasksDB = createSubtasksDB(db)
  const commentsDB = createCommentsDB(db)

  // Seed example data when database is fresh
  const { c } = db.prepare('SELECT COUNT(*) AS c FROM projects').get()
  if (c === 0) seedData({ projectsDB, tasksDB, subtasksDB, commentsDB })

  return { db, projectsDB, tasksDB, subtasksDB, commentsDB }
}

function seedData({ projectsDB, tasksDB, subtasksDB, commentsDB }) {
  // ── Project 1 ────────────────────────────────────────────────────────────
  const p1 = projectsDB.create({
    name: 'NexTask Development',
    description: 'Building the NexTask desktop app',
    color: '#3b82f6',
  })

  const t1 = tasksDB.create({
    project_id: p1.id,
    title: 'Set up project structure',
    description: 'Initialize Electron + Vue 3 project with Vite, configure vite.config.js and electron-builder.',
    status: 'todo',
    priority: 'high',
  })
  tasksDB.updateStatus(t1.id, 'in_progress')
  tasksDB.updateStatus(t1.id, 'done')

  const t2 = tasksDB.create({
    project_id: p1.id,
    title: 'Implement SQLite database layer',
    description: 'Set up better-sqlite3, define schema, and create CRUD operations for all entities.',
    status: 'todo',
    priority: 'high',
  })
  tasksDB.updateStatus(t2.id, 'in_progress')

  subtasksDB.create({ task_id: t2.id, title: 'Define schema (projects, tasks, subtasks, comments)' })
  subtasksDB.create({ task_id: t2.id, title: 'Implement projects queries' })
  subtasksDB.create({ task_id: t2.id, title: 'Implement tasks queries with time tracking' })
  subtasksDB.create({ task_id: t2.id, title: 'Implement subtasks & comments queries' })

  commentsDB.create({ task_id: t2.id, content: 'Using better-sqlite3 for synchronous access — no async complexity in the main process.' })

  const t3 = tasksDB.create({
    project_id: p1.id,
    title: 'Build Vue UI components',
    description: 'Create Sidebar, Kanban board, TaskCard, TaskDetail panel, and modals.',
    status: 'todo',
    priority: 'medium',
  })
  subtasksDB.create({ task_id: t3.id, title: 'Sidebar with project list' })
  subtasksDB.create({ task_id: t3.id, title: 'Kanban board layout' })
  subtasksDB.create({ task_id: t3.id, title: 'Task detail panel' })
  subtasksDB.create({ task_id: t3.id, title: 'Create/edit modals' })

  tasksDB.create({
    project_id: p1.id,
    title: 'Add keyboard shortcuts',
    description: 'Ctrl+N for new task, Ctrl+Shift+P for new project, Esc to close panels.',
    status: 'todo',
    priority: 'low',
  })

  tasksDB.create({
    project_id: p1.id,
    title: 'Write README and setup docs',
    description: 'Document installation, development, and build instructions.',
    status: 'blocked',
    priority: 'low',
  })

  // ── Project 2 ────────────────────────────────────────────────────────────
  const p2 = projectsDB.create({
    name: 'Personal Tasks',
    description: 'Personal todos and reminders',
    color: '#10b981',
  })

  tasksDB.create({
    project_id: p2.id,
    title: 'Review Electron security best practices',
    description: 'Read through the Electron security documentation and apply recommendations.',
    status: 'todo',
    priority: 'medium',
  })

  const t6 = tasksDB.create({
    project_id: p2.id,
    title: 'Weekly planning session',
    description: 'Plan tasks for the upcoming week and review progress from last week.',
    status: 'todo',
    priority: 'medium',
  })
  tasksDB.updateStatus(t6.id, 'in_progress')
  tasksDB.updateStatus(t6.id, 'paused')
}
