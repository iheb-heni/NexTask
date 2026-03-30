<script setup>
import { ref, onMounted } from 'vue'
import { Check, Plus, Trash2 } from 'lucide-vue-next'

const props = defineProps({
  taskId: { type: Number, required: true },
})

const subtasks    = ref([])
const newTitle    = ref('')
const addInputRef = ref(null)

async function fetchSubtasks() {
  subtasks.value = await window.electronAPI.subtasks.getByTask(props.taskId)
}

async function toggle(id) {
  const updated = await window.electronAPI.subtasks.toggle(id)
  const idx = subtasks.value.findIndex(s => s.id === id)
  if (idx !== -1) subtasks.value[idx] = updated
}

async function addSubtask() {
  const title = newTitle.value.trim()
  if (!title) return
  const sub = await window.electronAPI.subtasks.create({ task_id: props.taskId, title })
  subtasks.value.push(sub)
  newTitle.value = ''
  addInputRef.value?.focus()
}

async function removeSubtask(id) {
  await window.electronAPI.subtasks.delete(id)
  subtasks.value = subtasks.value.filter(s => s.id !== id)
}

onMounted(fetchSubtasks)
</script>

<template>
  <div>
    <!-- Subtask items -->
    <div class="subtask-list">
      <div
        v-for="sub in subtasks"
        :key="sub.id"
        class="subtask-item"
      >
        <!-- Checkbox -->
        <div
          class="subtask-checkbox"
          :class="{ checked: sub.completed }"
          @click="toggle(sub.id)"
        >
          <Check v-if="sub.completed" :size="10" />
        </div>

        <span class="subtask-title" :class="{ done: sub.completed }">{{ sub.title }}</span>

        <button class="subtask-delete btn-icon" @click="removeSubtask(sub.id)">
          <Trash2 :size="11" />
        </button>
      </div>

      <div v-if="!subtasks.length" style="font-size:12px; color:var(--text-muted); padding:4px 8px;">
        No subtasks yet
      </div>
    </div>

    <!-- Add new subtask -->
    <div class="subtask-add-row">
      <input
        ref="addInputRef"
        v-model="newTitle"
        class="subtask-add-input"
        placeholder="Add subtask..."
        maxlength="200"
        @keydown.enter="addSubtask"
        @keydown.esc="newTitle = ''"
      />
      <button
        class="btn btn-secondary btn-sm"
        :disabled="!newTitle.trim()"
        @click="addSubtask"
      >
        <Plus :size="13" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.subtask-delete { opacity: 0; transition: opacity var(--transition); }
.subtask-item:hover .subtask-delete { opacity: 1; }
</style>
