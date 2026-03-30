<script setup>
import { ref, onMounted } from 'vue'
import { X } from 'lucide-vue-next'
import { useProjectStore } from '../../stores/projects.js'

const props = defineProps({
  project: { type: Object, default: null }, // null = create mode
})
const emit = defineEmits(['close'])

const projectStore = useProjectStore()

const COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#ef4444',
  '#8b5cf6', '#06b6d4', '#f97316', '#ec4899',
  '#14b8a6', '#a855f7',
]

const form = ref({
  name:        '',
  description: '',
  color:       '#3b82f6',
})
const saving = ref(false)
const nameInput = ref(null)

onMounted(() => {
  if (props.project) {
    form.value = {
      name:        props.project.name,
      description: props.project.description || '',
      color:       props.project.color || '#3b82f6',
    }
  }
  setTimeout(() => nameInput.value?.focus(), 60)
})

async function save() {
  if (!form.value.name.trim()) return
  saving.value = true
  try {
    if (props.project) {
      await projectStore.updateProject(props.project.id, form.value)
    } else {
      await projectStore.createProject(form.value)
    }
    emit('close')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <Teleport to="body">
    <div class="modal-overlay" @click.self="$emit('close')">
      <div class="modal" role="dialog" aria-modal="true">
        <div class="modal-header">
          <span class="modal-title">{{ project ? 'Edit Project' : 'New Project' }}</span>
          <button class="btn-icon" @click="$emit('close')"><X :size="16" /></button>
        </div>

        <div class="modal-body">
          <div class="form-group">
            <label class="form-label">Name <span style="color:var(--danger)">*</span></label>
            <input
              ref="nameInput"
              v-model="form.name"
              class="form-input"
              placeholder="Project name..."
              maxlength="100"
              @keydown.enter="save"
              @keydown.esc="$emit('close')"
            />
          </div>

          <div class="form-group">
            <label class="form-label">Description</label>
            <textarea
              v-model="form.description"
              class="form-textarea"
              placeholder="What is this project about?"
              rows="3"
            />
          </div>

          <div class="form-group">
            <label class="form-label">Color</label>
            <div class="color-picker-row">
              <div
                v-for="color in COLORS"
                :key="color"
                class="color-swatch"
                :class="{ selected: form.color === color }"
                :style="{ background: color }"
                @click="form.color = color"
                :title="color"
              />
            </div>
          </div>

          <!-- Preview -->
          <div style="display:flex; align-items:center; gap:10px; padding:10px 12px; background:var(--surface-2); border-radius:var(--radius-sm);">
            <span style="width:10px; height:10px; border-radius:50%;" :style="{ background: form.color }" />
            <span style="font-size:13px; font-weight:500;">{{ form.name || 'Project name' }}</span>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn btn-secondary" @click="$emit('close')">Cancel</button>
          <button
            class="btn btn-primary"
            :disabled="!form.name.trim() || saving"
            @click="save"
          >
            {{ project ? 'Save changes' : 'Create project' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
