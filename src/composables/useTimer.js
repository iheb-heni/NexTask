import { ref, watch, onMounted, onUnmounted } from 'vue'
import { getLiveSeconds, formatDuration } from '../utils/time.js'

/**
 * Provides a live-updating timer display for a task.
 * Automatically starts/stops ticking based on task.status.
 *
 * @param {import('vue').Ref} taskRef - reactive ref to a task object
 * @returns {{ liveSeconds: Ref<number>, liveFormatted: Ref<string> }}
 */
export function useTimer(taskRef) {
  const liveSeconds  = ref(0)
  const liveFormatted = ref('0s')
  let interval = null

  function tick() {
    if (!taskRef.value) return
    liveSeconds.value   = getLiveSeconds(taskRef.value)
    liveFormatted.value = formatDuration(liveSeconds.value)
  }

  function startTicking() {
    stopTicking()
    tick()
    interval = setInterval(tick, 1000)
  }

  function stopTicking() {
    if (interval) {
      clearInterval(interval)
      interval = null
    }
    tick() // Final snapshot
  }

  watch(
    () => taskRef.value?.status,
    (status) => {
      if (status === 'in_progress') startTicking()
      else stopTicking()
    },
    { immediate: true }
  )

  onMounted(() => {
    if (taskRef.value?.status === 'in_progress') startTicking()
    else tick()
  })

  onUnmounted(stopTicking)

  return { liveSeconds, liveFormatted }
}
