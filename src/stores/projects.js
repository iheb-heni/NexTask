import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useProjectStore = defineStore('projects', () => {
  const projects          = ref([])
  const selectedProjectId = ref(null)

  const selectedProject = computed(() =>
    projects.value.find(p => p.id === selectedProjectId.value) ?? null
  )

  async function fetchProjects() {
    projects.value = await window.electronAPI.projects.getAll()
    // Auto-select first project if none selected
    if (!selectedProjectId.value && projects.value.length > 0) {
      selectedProjectId.value = projects.value[0].id
    }
  }

  async function createProject(data) {
    const project = await window.electronAPI.projects.create(data)
    await fetchProjects()
    selectedProjectId.value = project.id
    return project
  }

  async function updateProject(id, data) {
    await window.electronAPI.projects.update(id, data)
    await fetchProjects()
  }

  async function deleteProject(id) {
    await window.electronAPI.projects.delete(id)
    if (selectedProjectId.value === id) {
      const remaining = projects.value.filter(p => p.id !== id)
      selectedProjectId.value = remaining[0]?.id ?? null
    }
    await fetchProjects()
  }

  function selectProject(id) {
    selectedProjectId.value = id
  }

  return {
    projects,
    selectedProjectId,
    selectedProject,
    fetchProjects,
    createProject,
    updateProject,
    deleteProject,
    selectProject,
  }
})
