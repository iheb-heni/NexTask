<script setup>
import { computed } from 'vue'
import { Plus, Inbox } from 'lucide-vue-next'
import { useTaskStore } from '../../stores/tasks.js'
import { useProjectStore } from '../../stores/projects.js'
import { useAppStore } from '../../stores/app.js'
import TaskCard from './TaskCard.vue'
import TaskList from './TaskList.vue'

const emit = defineEmits(['new-task'])

const taskStore    = useTaskStore()
const projectStore = useProjectStore()
const appStore     = useAppStore()

const columns = [
  { key: 'todo',        label: 'Todo',        color: 'var(--status-todo)' },
  { key: 'in_progress', label: 'In Progress',  color: 'var(--status-in_progress)' },
  { key: 'paused',      label: 'Paused',       color: 'var(--status-paused)' },
  { key: 'blocked',     label: 'Blocked',      color: 'var(--status-blocked)' },
  { key: 'done',        label: 'Done',         color: 'var(--status-done)' },
]
</script>

<template>
  <!-- No project selected -->
  <div v-if="!projectStore.selectedProject" class="empty-state" style="flex:1">
    <Inbox :size="48" />
    <p style="font-size:16px; font-weight:500; color:var(--text-secondary)">Select a project to get started</p>
    <p>Create a project from the sidebar, then add tasks here.</p>
  </div>

  <!-- Board view -->
  <template v-else-if="appStore.viewMode === 'board'">
    <div class="board">
      <div
        v-for="col in columns"
        :key="col.key"
        class="board-column"
      >
        <!-- Column header -->
        <div class="board-column-header">
          <span class="board-column-dot" :style="{ background: col.color }" />
          <span class="board-column-label" :style="{ color: col.color }">{{ col.label }}</span>
          <span class="board-column-count">{{ taskStore.tasksByStatus[col.key]?.length ?? 0 }}</span>
        </div>

        <!-- Task cards -->
        <div class="board-column-body">
          <TaskCard
            v-for="task in taskStore.tasksByStatus[col.key]"
            :key="task.id"
            :task="task"
          />

          <!-- Empty column placeholder -->
          <div
            v-if="!taskStore.tasksByStatus[col.key]?.length"
            class="empty-state"
            style="padding: 24px 8px; font-size:12px;"
          >
            <p>No tasks</p>
          </div>

          <!-- Add task shortcut in todo column -->
          <button
            v-if="col.key === 'todo'"
            class="btn btn-ghost btn-sm"
            style="width:100%; justify-content:flex-start; margin-top:4px;"
            @click="$emit('new-task')"
          >
            <Plus :size="13" />
            Add task
          </button>
        </div>
      </div>
    </div>
  </template>

  <!-- List view -->
  <TaskList v-else @new-task="$emit('new-task')" />
</template>
