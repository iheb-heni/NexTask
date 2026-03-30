<script setup>
import { computed, toRef } from 'vue'
import { MessageSquare, CheckSquare, Clock, AlertTriangle, ChevronRight } from 'lucide-vue-next'
import { useAppStore } from '../../stores/app.js'
import { useTaskStore } from '../../stores/tasks.js'
import { useTimer } from '../../composables/useTimer.js'

const props = defineProps({
  task: { type: Object, required: true },
})

const appStore  = useAppStore()
const taskStore = useTaskStore()

const taskRef = toRef(props, 'task')
const { liveFormatted } = useTimer(taskRef)

const isSelected = computed(() => appStore.selectedTask?.id === props.task.id)

const statusLabel = {
  todo:        'Todo',
  in_progress: 'In Progress',
  paused:      'Paused',
  blocked:     'Blocked',
  done:        'Done',
}

const priorityLabel = {
  low:    'Low',
  medium: 'Med',
  high:   'High',
}

const subtaskProgress = computed(() => {
  const total    = props.task.subtask_count  || 0
  const done     = props.task.subtask_done   || 0
  return total ? `${done}/${total}` : null
})

function open() {
  appStore.setSelectedTask(props.task)
}
</script>

<template>
  <div
    class="task-card"
    :class="[`status-${task.status}`, { active: isSelected }]"
    @click="open"
  >
    <!-- Card header -->
    <div class="task-card-header">
      <p class="task-card-title">{{ task.title }}</p>
      <ChevronRight :size="14" style="color:var(--text-muted); flex-shrink:0; margin-top:1px;" />
    </div>

    <!-- Description excerpt -->
    <p v-if="task.description" class="task-card-desc">{{ task.description }}</p>

    <!-- Footer badges & meta -->
    <div class="task-card-footer">
      <!-- Priority -->
      <span :class="`badge badge-priority-${task.priority}`">
        {{ priorityLabel[task.priority] }}
      </span>

      <!-- Spacer -->
      <span style="flex:1;" />

      <!-- Timer (only when in_progress) -->
      <template v-if="task.status === 'in_progress'">
        <span class="task-card-meta" style="color:var(--status-in_progress)">
          <span class="pulse-dot" />
          {{ liveFormatted }}
        </span>
      </template>

      <!-- Paused time -->
      <template v-else-if="task.total_time > 0">
        <span class="task-card-meta">
          <Clock :size="11" />
          {{ liveFormatted }}
        </span>
      </template>

      <!-- Subtask progress -->
      <span v-if="subtaskProgress" class="task-card-meta">
        <CheckSquare :size="11" />
        {{ subtaskProgress }}
      </span>

      <!-- Comment count -->
      <span v-if="task.comment_count > 0" class="task-card-meta">
        <MessageSquare :size="11" />
        {{ task.comment_count }}
      </span>

      <!-- Blocked indicator -->
      <span v-if="task.status === 'blocked'" class="task-card-meta" style="color:var(--danger)">
        <AlertTriangle :size="11" />
      </span>
    </div>
  </div>
</template>
