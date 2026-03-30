import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAppStore } from './app.js'

const STATUSES = ['todo', 'in_progress', 'paused', 'blocked', 'done']

export const useTaskStore = defineStore('tasks', () => {
  const tasks   = ref([])
  const loading = ref(false)

  const tasksByStatus = computed(() => {
    const map = {}
    for (const s of STATUSES) map[s] = []
    for (const t of tasks.value) {
      if (map[t.status]) map[t.status].push(t)
    }
    return map
  })

  async function fetchTasks(projectId) {
    if (!projectId) { tasks.value = []; return }
    loading.value = true
    try {
      tasks.value = await window.electronAPI.tasks.getByProject(projectId)
    } finally {
      loading.value = false
    }
  }

  async function createTask(data) {
    const task = await window.electronAPI.tasks.create(data)
    tasks.value.unshift(task)
    return task
  }

  async function updateTask(id, data) {
    const updated = await window.electronAPI.tasks.update(id, data)
    _replace(updated)
    // Sync selected task in app store
    const appStore = useAppStore()
    if (appStore.selectedTask?.id === id) appStore.setSelectedTask(updated)
    return updated
  }

  async function updateStatus(id, status) {
    const updated = await window.electronAPI.tasks.updateStatus(id, status)
    _replace(updated)
    const appStore = useAppStore()
    if (appStore.selectedTask?.id === id) appStore.setSelectedTask(updated)
    if (status === 'done') {
      window.electronAPI.app.showNotification('Task complete!', `"${updated.title}" marked as done.`)
    }
    return updated
  }

  async function deleteTask(id) {
    await window.electronAPI.tasks.delete(id)
    tasks.value = tasks.value.filter(t => t.id !== id)
    const appStore = useAppStore()
    if (appStore.selectedTask?.id === id) appStore.closeTask()
  }

  function _replace(updated) {
    const idx = tasks.value.findIndex(t => t.id === updated.id)
    if (idx !== -1) tasks.value[idx] = updated
  }

  return {
    tasks,
    loading,
    tasksByStatus,
    fetchTasks,
    createTask,
    updateTask,
    updateStatus,
    deleteTask,
  }
})
