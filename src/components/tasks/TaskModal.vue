<script setup>
import { ref, watch, onMounted } from 'vue'
import { X, Plus } from 'lucide-vue-next'
import { useTaskStore } from '../../stores/tasks.js'
import { useProjectStore } from '../../stores/projects.js'

const props = defineProps({
  task: { type: Object, default: null }, // null = create mode
})
const emit = defineEmits(['close'])

const taskStore    = useTaskStore()
const projectStore = useProjectStore()

const form = ref({
  title:       '',
  description: '',
  priority:    'medium',
  status:      'todo',
})

const saving = ref(false)
const titleInput = ref(null)

onMounted(() => {
  if (props.task) {
    form.value = {
      title:       props.task.title,
      description: props.task.description || '',
      priority:    props.task.priority,
      status:      props.task.status,
    }
  }
  setTimeout(() => titleInput.value?.focus(), 60)
})

async function save() {
  if (!form.value.title.trim()) return
  saving.value = true
  try {
    if (props.task) {
      await taskStore.updateTask(props.task.id, form.value)
    } else {
      await taskStore.createTask({
        ...form.value,
        project_id: projectStore.selectedProjectId,
      })
    }
    emit('close')
  } finally {
    saving.value = false
  }
}

function onKeydown(e) {
  if (e.key === 'Escape') emit('close')
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') save()
}
</script>

<template>
  <Teleport to="body">
    <div class="modal-overlay" @click.self="$emit('close')" @keydown="onKeydown" tabindex="-1">
      <div class="modal" role="dialog" aria-modal="true">
        <!-- Header -->
        <div class="modal-header">
          <span class="modal-title">{{ task ? 'Edit Task' : 'New Task' }}</span>
          <button class="btn-icon" @click="$emit('close')"><X :size="16" /></button>
        </div>

        <!-- Body -->
        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Title <span style="color:var(--danger)">*</span></label>
            <input
              ref="titleInput"
              v-model="form.title"
              class="form-input"
              placeholder="Task title..."
              maxlength="200"
              @keydown.enter.ctrl="save"
              @keydown.enter.meta="save"
            />
          </div>

          <div class="form-group">
            <label class="form-label">Description</label>
            <textarea
              v-model="form.description"
              class="form-textarea"
              placeholder="Add more details about this task..."
              rows="4"
            />
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:12px;">
            <div class="form-group">
              <label class="form-label">Priority</label>
              <select v-model="form.priority" class="form-select">
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Status</label>
              <select v-model="form.status" class="form-select">
                <option value="todo">Todo</option>
                <option value="in_progress">In Progress</option>
                <option value="paused">Paused</option>
                <option value="blocked">Blocked</option>
                <option value="done">Done</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="modal-footer">
          <span style="font-size:11px; color:var(--text-muted);">Ctrl+Enter to save</span>
          <button class="btn btn-secondary" @click="$emit('close')">Cancel</button>
          <button
            class="btn btn-primary"
            :disabled="!form.title.trim() || saving"
            @click="save"
          >
            {{ task ? 'Save changes' : 'Create task' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
