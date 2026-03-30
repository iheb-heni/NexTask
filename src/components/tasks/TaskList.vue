<script setup>
import { Clock, MessageSquare, CheckSquare, Plus } from 'lucide-vue-next'
import { useTaskStore } from '../../stores/tasks.js'
import { useAppStore } from '../../stores/app.js'
import { formatDuration, getLiveSeconds } from '../../utils/time.js'

const emit = defineEmits(['new-task'])

const taskStore = useTaskStore()
const appStore  = useAppStore()

const STATUS_COLORS = {
  todo:        'var(--status-todo)',
  in_progress: 'var(--status-in_progress)',
  paused:      'var(--status-paused)',
  blocked:     'var(--status-blocked)',
  done:        'var(--status-done)',
}

const STATUS_LABELS = {
  todo:        'Todo',
  in_progress: 'In Progress',
  paused:      'Paused',
  blocked:     'Blocked',
  done:        'Done',
}

const PRIORITY_COLORS = {
  low:    'var(--priority-low)',
  medium: 'var(--priority-medium)',
  high:   'var(--priority-high)',
}
</script>

<template>
  <div class="task-list">
    <!-- Header -->
    <div class="task-list-header">
      <span>Title</span>
      <span>Status</span>
      <span>Priority</span>
      <span>Time</span>
      <span>Progress</span>
    </div>

    <!-- Empty state -->
    <div v-if="!taskStore.tasks.length" class="empty-state">
      <CheckSquare :size="36" />
      <p>No tasks yet</p>
      <button class="btn btn-primary btn-sm" @click="$emit('new-task')">
        <Plus :size="13" />
        Add first task
      </button>
    </div>

    <!-- Rows -->
    <div
      v-for="task in taskStore.tasks"
      :key="task.id"
      class="task-list-row"
      :class="{ active: appStore.selectedTask?.id === task.id, 'status-done': task.status === 'done' }"
      @click="appStore.setSelectedTask(task)"
    >
      <!-- Title -->
      <div style="min-width:0;">
        <div style="font-size:13px; font-weight:500; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;"
          :style="task.status === 'done' ? 'text-decoration:line-through; color:var(--text-muted)' : ''">
          {{ task.title }}
        </div>
        <div v-if="task.description" style="font-size:11px; color:var(--text-muted); white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
          {{ task.description }}
        </div>
      </div>

      <!-- Status badge -->
      <span :class="`badge badge-${task.status}`">
        <span v-if="task.status === 'in_progress'" class="pulse-dot" />
        {{ STATUS_LABELS[task.status] }}
      </span>

      <!-- Priority -->
      <span style="font-size:12px; font-weight:600;" :style="{ color: PRIORITY_COLORS[task.priority] }">
        {{ task.priority.charAt(0).toUpperCase() + task.priority.slice(1) }}
      </span>

      <!-- Time -->
      <div style="display:flex; align-items:center; gap:4px; font-size:12px; color:var(--text-muted);">
        <Clock :size="11" />
        {{ formatDuration(getLiveSeconds(task)) || '—' }}
      </div>

      <!-- Subtask progress -->
      <div style="display:flex; align-items:center; gap:8px;">
        <template v-if="task.subtask_count > 0">
          <div style="flex:1; height:4px; background:var(--border); border-radius:2px; overflow:hidden; min-width:50px;">
            <div :style="{
              width: (task.subtask_done / task.subtask_count * 100) + '%',
              background: 'var(--success)',
              height: '100%',
              borderRadius: '2px',
              transition: 'width 300ms'
            }" />
          </div>
          <span style="font-size:11px; color:var(--text-muted);">{{ task.subtask_done }}/{{ task.subtask_count }}</span>
        </template>
        <span v-else style="font-size:11px; color:var(--text-muted);">—</span>
      </div>
    </div>
  </div>
</template>
