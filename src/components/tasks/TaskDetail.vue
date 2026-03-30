<script setup>
import { computed } from 'vue'
import { X, Pencil, Trash2, Play, Pause, Ban, Check, RotateCcw } from 'lucide-vue-next'
import { useAppStore } from '../../stores/app.js'
import { useTaskStore } from '../../stores/tasks.js'
import { useTimer } from '../../composables/useTimer.js'
import { formatDate } from '../../utils/time.js'
import SubtaskList from '../subtasks/SubtaskList.vue'
import CommentList from '../comments/CommentList.vue'

defineEmits(['edit'])

const appStore  = useAppStore()
const taskStore = useTaskStore()

// useTimer needs a ref whose .value is the task
const taskRef = computed(() => appStore.selectedTask)
const { liveFormatted } = useTimer(taskRef)

const statuses = [
  { key: 'todo',        label: 'Todo',       icon: RotateCcw },
  { key: 'in_progress', label: 'In Progress', icon: Play      },
  { key: 'paused',      label: 'Paused',      icon: Pause     },
  { key: 'blocked',     label: 'Blocked',     icon: Ban       },
  { key: 'done',        label: 'Done',        icon: Check     },
]

async function changeStatus(status) {
  if (!appStore.selectedTask || appStore.selectedTask.status === status) return
  await taskStore.updateStatus(appStore.selectedTask.id, status)
}

async function deleteTask() {
  if (!appStore.selectedTask) return
  if (!confirm(`Delete "${appStore.selectedTask.title}"?`)) return
  await taskStore.deleteTask(appStore.selectedTask.id)
}
</script>

<template>
  <Transition name="slide-right">
    <aside v-if="appStore.selectedTask" class="detail-panel">
      <!-- Header -->
      <div class="detail-header">
        <div style="flex:1; min-width:0;">
          <div class="detail-title">{{ appStore.selectedTask.title }}</div>
        </div>
        <div class="detail-header-actions">
          <button class="btn-icon" title="Edit task" @click="$emit('edit', appStore.selectedTask)">
            <Pencil :size="14" />
          </button>
          <button class="btn-icon" title="Delete task" style="color:var(--danger)" @click="deleteTask">
            <Trash2 :size="14" />
          </button>
          <button class="btn-icon" title="Close (Esc)" @click="appStore.closeTask()">
            <X :size="16" />
          </button>
        </div>
      </div>

      <!-- Body -->
      <div class="detail-body">
        <!-- Description -->
        <div v-if="appStore.selectedTask.description" class="detail-section">
          <div class="detail-section-label">Description</div>
          <p class="detail-desc">{{ appStore.selectedTask.description }}</p>
        </div>

        <!-- Status selector -->
        <div class="detail-section">
          <div class="detail-section-label">Status</div>
          <div class="status-selector">
            <button
              v-for="s in statuses"
              :key="s.key"
              class="status-option badge"
              :class="[`badge-${s.key}`, { selected: appStore.selectedTask.status === s.key }]"
              @click="changeStatus(s.key)"
            >
              <component :is="s.icon" :size="10" />
              {{ s.label }}
            </button>
          </div>
        </div>

        <!-- Time tracking -->
        <div class="detail-section">
          <div class="detail-section-label">Time Tracking</div>
          <div class="detail-meta-grid">
            <!-- Live / total time — spans full width -->
            <div class="detail-meta-item" style="grid-column: 1 / -1;">
              <span class="detail-meta-key">
                {{ appStore.selectedTask.status === 'in_progress' ? 'Elapsed (running)' : 'Total time' }}
              </span>
              <span
                class="timer-display"
                :class="{ running: appStore.selectedTask.status === 'in_progress' }"
              >
                <span
                  v-if="appStore.selectedTask.status === 'in_progress'"
                  class="pulse-dot"
                  style="display:inline-block; margin-right:6px;"
                />
                {{ liveFormatted }}
              </span>
            </div>

            <div class="detail-meta-item">
              <span class="detail-meta-key">Started</span>
              <span class="detail-meta-value">{{ formatDate(appStore.selectedTask.started_at) }}</span>
            </div>
            <div class="detail-meta-item">
              <span class="detail-meta-key">Completed</span>
              <span class="detail-meta-value">{{ formatDate(appStore.selectedTask.ended_at) }}</span>
            </div>
          </div>
        </div>

        <!-- Priority -->
        <div class="detail-section">
          <div class="detail-section-label">Priority</div>
          <span
            :class="`badge badge-priority-${appStore.selectedTask.priority}`"
            style="align-self:flex-start;"
          >
            {{ appStore.selectedTask.priority.charAt(0).toUpperCase() + appStore.selectedTask.priority.slice(1) }}
          </span>
        </div>

        <!-- Subtasks -->
        <div class="detail-section">
          <div class="detail-section-label" style="display:flex; align-items:center; justify-content:space-between;">
            <span>Subtasks</span>
            <span style="color:var(--text-muted); font-weight:400; text-transform:none; font-size:11px; letter-spacing:0;">
              {{ appStore.selectedTask.subtask_done ?? 0 }} / {{ appStore.selectedTask.subtask_count ?? 0 }} done
            </span>
          </div>
          <SubtaskList :task-id="appStore.selectedTask.id" />
        </div>

        <!-- Comments -->
        <div class="detail-section">
          <div class="detail-section-label">Comments</div>
          <CommentList :task-id="appStore.selectedTask.id" />
        </div>

        <!-- Created timestamp -->
        <div style="font-size:11px; color:var(--text-muted); text-align:center; padding-bottom:8px;">
          Created {{ formatDate(appStore.selectedTask.created_at) }}
        </div>
      </div>
    </aside>
  </Transition>
</template>
