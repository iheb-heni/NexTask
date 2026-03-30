# NexTask — Offline-First Developer Task Manager

A fast, modern desktop task manager built with **Electron + Vue 3 + SQLite**.
Works 100% offline — no cloud, no API, no internet dependency.

---

## Features

- **Project management** — create, edit, delete projects with custom colors
- **Task management** — full CRUD with title, description, priority, status
- **Kanban board** — 5-column view (Todo / In Progress / Paused / Blocked / Done)
- **List view** — sortable table view
- **Automatic time tracking** — timer starts/pauses/stops automatically on status change
- **Subtasks** — checkbox system per task
- **Comments** — timestamped notes per task
- **Dark / Light theme** toggle
- **Export / Import** — JSON data portability
- **Keyboard shortcuts**: `Ctrl+N` new task, `Ctrl+Shift+P` new project, `Esc` close

---

## Tech Stack

| Layer       | Technology              |
|-------------|-------------------------|
| Desktop     | Electron 29             |
| Frontend    | Vue 3 + Vite (Composition API) |
| State       | Pinia                   |
| Database    | SQLite via better-sqlite3 |
| Icons       | Lucide Vue              |
| Build       | electron-builder        |

---

## Getting Started

### Prerequisites

- **Node.js** 18+ (LTS recommended)
- **npm** 9+

### Install

```bash
cd NexTask
npm install
```

> `npm install` will also run `electron-builder install-app-deps` via the postinstall
> hook to rebuild `better-sqlite3` for your Electron version.

### Development

```bash
npm run dev
```

This starts the Vite dev server and Electron together. DevTools open automatically.

### Production Build

```bash
npm run build
```

Output is in the `release/` directory:
- **Linux**: `release/*.AppImage` and `release/*.deb`
- **macOS**: `release/*.dmg`
- **Windows**: `release/*.exe` (NSIS installer)

---

## Project Structure

```
NexTask/
├── electron/                  # Electron main process
│   ├── main.js                # App window, IPC handlers, shortcuts
│   ├── preload.js             # Secure bridge (contextBridge)
│   └── database/
│       ├── index.js           # DB init & seeding
│       ├── schema.js          # CREATE TABLE statements
│       ├── projects.js        # Projects CRUD
│       ├── tasks.js           # Tasks CRUD + time tracking logic
│       ├── subtasks.js        # Subtasks CRUD
│       └── comments.js        # Comments CRUD
│
├── src/                       # Vue 3 renderer
│   ├── main.js                # App entry point
│   ├── App.vue                # Root component + modal orchestration
│   ├── stores/
│   │   ├── app.js             # Theme, selected task, view mode
│   │   ├── projects.js        # Project state & API calls
│   │   └── tasks.js           # Task state & API calls
│   ├── composables/
│   │   └── useTimer.js        # Live timer (updates every second)
│   ├── utils/
│   │   └── time.js            # Duration formatting helpers
│   ├── assets/styles/
│   │   └── main.css           # Full design system (CSS vars, dark/light themes)
│   └── components/
│       ├── layout/
│       │   ├── Sidebar.vue    # Project list, theme toggle, export/import
│       │   └── TopBar.vue     # Project header, view toggle, new task
│       ├── tasks/
│       │   ├── TaskBoard.vue  # Kanban / list view switcher
│       │   ├── TaskList.vue   # List view table
│       │   ├── TaskCard.vue   # Kanban card with live timer
│       │   ├── TaskDetail.vue # Right-panel detail view
│       │   └── TaskModal.vue  # Create / edit task modal
│       ├── projects/
│       │   └── ProjectModal.vue
│       ├── subtasks/
│       │   └── SubtaskList.vue
│       └── comments/
│           └── CommentList.vue
│
├── index.html
├── vite.config.js
├── package.json
└── README.md
```

---

## Time Tracking Logic

| Status change      | Effect                                                    |
|--------------------|-----------------------------------------------------------|
| → `in_progress`    | `started_at = now`                                        |
| → `paused`         | `total_time += (now - started_at)`, clear `started_at`   |
| → `todo`/`blocked` | Same as paused — accumulates any elapsed time             |
| → `done`           | Same accumulation + `ended_at = now`, clear `started_at` |

The live timer in `TaskCard` and `TaskDetail` ticks every second for `in_progress` tasks.

---

## Database

SQLite file location:
- **Development**: `./nextask.db` (project root)
- **Production**: `~/.config/NexTask/nextask.db` (Linux) or equivalent userData path

Tables: `projects`, `tasks`, `subtasks`, `comments` — all with cascading deletes.

---

## Keyboard Shortcuts

| Shortcut          | Action               |
|-------------------|----------------------|
| `Ctrl+N`          | New task             |
| `Ctrl+Shift+P`    | New project          |
| `Esc`             | Close modal / panel  |
| `Ctrl+Enter`      | Save form (in modal) |
