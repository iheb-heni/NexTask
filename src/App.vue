<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { useAppStore }     from './stores/app.js'
import { useProjectStore } from './stores/projects.js'
import { useTaskStore }    from './stores/tasks.js'
import Sidebar       from './components/layout/Sidebar.vue'
import TopBar        from './components/layout/TopBar.vue'
import TaskBoard     from './components/tasks/TaskBoard.vue'
import TaskDetail    from './components/tasks/TaskDetail.vue'
import TaskModal     from './components/tasks/TaskModal.vue'
import ProjectModal  from './components/projects/ProjectModal.vue'

const appStore     = useAppStore()
const projectStore = useProjectStore()
const taskStore    = useTaskStore()

const showTaskModal    = ref(false)
const showProjectModal = ref(false)
const editingTask      = ref(null)
const editingProject   = ref(null)

// Open task modal for editing
function openEditTask(task) {
  editingTask.value = task
  showTaskModal.value = true
}

function closeTaskModal() {
  showTaskModal.value = false
  editingTask.value   = null
}

function openEditProject(project) {
  editingProject.value   = project
  showProjectModal.value = true
}

function closeProjectModal() {
  showProjectModal.value = false
  editingProject.value   = null
}

// Keyboard shortcut handlers from main process
function handleNewTask()    { showTaskModal.value = true }
function handleNewProject() { showProjectModal.value = true }
function handleEscape() {
  if (showTaskModal.value)    { closeTaskModal();    return }
  if (showProjectModal.value) { closeProjectModal(); return }
  appStore.closeTask()
}

onMounted(async () => {
  // Fetch initial data
  await projectStore.fetchProjects()

  // Electron shortcut listeners
  window.electronAPI?.on('shortcut:new-task',    handleNewTask)
  window.electronAPI?.on('shortcut:new-project', handleNewProject)
  window.electronAPI?.on('shortcut:escape',       handleEscape)

  // Keyboard fallback (for non-Electron/browser dev)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') handleEscape()
  })
})
</script>

<template>
  <div class="app" :class="{ 'theme-light': appStore.theme === 'light' }">
    <!-- Sidebar -->
    <Sidebar
      @new-project="showProjectModal = true"
      @edit-project="openEditProject"
    />

    <!-- Main content -->
    <div class="main-content">
      <TopBar @new-task="showTaskModal = true" />
      <TaskBoard @new-task="showTaskModal = true" />
    </div>

    <!-- Task detail panel -->
    <TaskDetail @edit="openEditTask" />

    <!-- Modals -->
    <Transition name="fade">
      <TaskModal
        v-if="showTaskModal"
        :task="editingTask"
        @close="closeTaskModal"
      />
    </Transition>

    <Transition name="fade">
      <ProjectModal
        v-if="showProjectModal"
        :project="editingProject"
        @close="closeProjectModal"
      />
    </Transition>
  </div>
</template>
