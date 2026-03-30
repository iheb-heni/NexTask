import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {
  const theme    = ref(localStorage.getItem('theme') || 'dark')
  const viewMode = ref(localStorage.getItem('viewMode') || 'board') // 'board' | 'list'
  const selectedTask = ref(null)

  function toggleTheme() {
    theme.value = theme.value === 'dark' ? 'light' : 'dark'
    localStorage.setItem('theme', theme.value)
  }

  function setViewMode(mode) {
    viewMode.value = mode
    localStorage.setItem('viewMode', mode)
  }

  function setSelectedTask(task) {
    selectedTask.value = task
  }

  function closeTask() {
    selectedTask.value = null
  }

  return { theme, viewMode, selectedTask, toggleTheme, setViewMode, setSelectedTask, closeTask }
})
