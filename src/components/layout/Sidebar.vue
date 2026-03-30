<script setup>
import { ref, watch } from 'vue'
import {
  CheckSquare, FolderOpen, Plus, Pencil, Trash2,
  Moon, Sun, Download, Upload,
} from 'lucide-vue-next'
import { useProjectStore } from '../../stores/projects.js'
import { useTaskStore } from '../../stores/tasks.js'
import { useAppStore } from '../../stores/app.js'

const emit = defineEmits(['new-project', 'edit-project'])

const projectStore = useProjectStore()
const taskStore    = useTaskStore()
const appStore     = useAppStore()

const editingProject = ref(null)

function selectProject(id) {
  projectStore.selectProject(id)
  taskStore.fetchTasks(id)
  appStore.closeTask()
}

async function deleteProject(project) {
  if (!confirm(`Delete "${project.name}" and all its tasks?`)) return
  await projectStore.deleteProject(project.id)
  if (projectStore.selectedProjectId) {
    await taskStore.fetchTasks(projectStore.selectedProjectId)
  }
}

async function handleExport() {
  const result = await window.electronAPI.app.exportData()
  if (result.success) alert(`Exported to: ${result.filePath}`)
}

async function handleImport() {
  const result = await window.electronAPI.app.importData()
  if (result.success) {
    await projectStore.fetchProjects()
    if (projectStore.selectedProjectId) {
      await taskStore.fetchTasks(projectStore.selectedProjectId)
    }
  }
}

// Keep task list in sync when selected project changes
watch(() => projectStore.selectedProjectId, (id) => {
  if (id) taskStore.fetchTasks(id)
}, { immediate: true })
</script>

<template>
  <aside class="sidebar">
    <!-- Header -->
    <div class="sidebar-header">
      <div class="sidebar-logo">
        <CheckSquare :size="16" />
      </div>
      <span class="sidebar-title">NexTask</span>
    </div>

    <!-- Project list -->
    <div class="sidebar-body">
      <div class="sidebar-section-label">Projects</div>

      <div
        v-for="project in projectStore.projects"
        :key="project.id"
        class="project-item"
        :class="{ active: project.id === projectStore.selectedProjectId }"
        @click="selectProject(project.id)"
      >
        <span class="project-dot" :style="{ background: project.color }" />

        <div class="project-info">
          <div class="project-name">{{ project.name }}</div>
          <div class="project-meta">
            {{ project.task_count ?? 0 }} tasks
            <template v-if="project.done_count">
              · {{ project.done_count }} done
            </template>
          </div>
        </div>

        <div class="project-actions" @click.stop>
          <button class="btn-icon" title="Edit project" @click="$emit('edit-project', project)">
            <Pencil :size="13" />
          </button>
          <button class="btn-icon" title="Delete project" @click="deleteProject(project)">
            <Trash2 :size="13" />
          </button>
        </div>
      </div>

      <div v-if="!projectStore.projects.length" class="empty-state" style="padding: 24px 8px;">
        <FolderOpen :size="28" />
        <p>No projects yet</p>
      </div>

      <!-- Add project -->
      <button class="btn btn-ghost" style="width:100%; margin-top:8px; justify-content:flex-start;" @click="$emit('new-project')">
        <Plus :size="15" />
        New Project
      </button>
    </div>

    <!-- Footer actions -->
    <div class="sidebar-footer">
      <button class="btn btn-ghost btn-sm" style="justify-content:flex-start;" @click="handleExport">
        <Download :size="14" />
        Export data
      </button>
      <button class="btn btn-ghost btn-sm" style="justify-content:flex-start;" @click="handleImport">
        <Upload :size="14" />
        Import data
      </button>
      <div class="divider" />
      <button class="btn btn-ghost btn-sm" style="justify-content:flex-start;" @click="appStore.toggleTheme()">
        <Sun v-if="appStore.theme === 'dark'" :size="14" />
        <Moon v-else :size="14" />
        {{ appStore.theme === 'dark' ? 'Light mode' : 'Dark mode' }}
      </button>
    </div>
  </aside>
</template>
