<script setup>
import { computed } from 'vue'
import { LayoutGrid, List, Plus, Loader2 } from 'lucide-vue-next'
import { useProjectStore } from '../../stores/projects.js'
import { useTaskStore } from '../../stores/tasks.js'
import { useAppStore } from '../../stores/app.js'

const emit = defineEmits(['new-task'])

const projectStore = useProjectStore()
const taskStore    = useTaskStore()
const appStore     = useAppStore()

const total    = computed(() => taskStore.tasks.length)
const inProg   = computed(() => taskStore.tasks.filter(t => t.status === 'in_progress').length)
const done     = computed(() => taskStore.tasks.filter(t => t.status === 'done').length)
const progress = computed(() => total.value ? Math.round((done.value / total.value) * 100) : 0)
</script>

<template>
  <header class="topbar">
    <div class="topbar-title">
      <span v-if="projectStore.selectedProject">
        {{ projectStore.selectedProject.name }}
      </span>
      <span v-else style="color: var(--text-muted)">Select a project</span>
    </div>

    <!-- Stats -->
    <div v-if="projectStore.selectedProject && total > 0" style="display:flex; align-items:center; gap:12px; font-size:12px; color:var(--text-muted);">
      <span>{{ total }} tasks</span>
      <span v-if="inProg > 0" style="color:var(--status-in_progress)">
        {{ inProg }} active
      </span>
      <div style="display:flex; align-items:center; gap:6px;">
        <div style="width:80px; height:4px; background:var(--border); border-radius:4px; overflow:hidden;">
          <div
            :style="{ width: progress + '%', background: 'var(--success)', height: '100%', transition: 'width 300ms ease', borderRadius: '4px' }"
          />
        </div>
        <span>{{ progress }}%</span>
      </div>
    </div>

    <div class="topbar-actions">
      <!-- View toggle -->
      <div class="view-toggle">
        <button
          class="view-toggle-btn"
          :class="{ active: appStore.viewMode === 'board' }"
          title="Kanban board"
          @click="appStore.setViewMode('board')"
        >
          <LayoutGrid :size="15" />
        </button>
        <button
          class="view-toggle-btn"
          :class="{ active: appStore.viewMode === 'list' }"
          title="List view"
          @click="appStore.setViewMode('list')"
        >
          <List :size="15" />
        </button>
      </div>

      <!-- New task -->
      <button
        class="btn btn-primary btn-sm"
        :disabled="!projectStore.selectedProject"
        @click="$emit('new-task')"
        title="New task (Ctrl+N)"
      >
        <Loader2 v-if="taskStore.loading" :size="13" class="spin" />
        <Plus v-else :size="13" />
        New Task
      </button>
    </div>
  </header>
</template>

<style scoped>
.spin { animation: spin 0.8s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
</style>
