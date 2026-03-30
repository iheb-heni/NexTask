/**
 * Format a duration in seconds to a human-readable string.
 * e.g.  3723 → "1h 2m"
 *         90 → "1m 30s"
 *         45 → "45s"
 */
export function formatDuration(seconds) {
  if (!seconds || seconds <= 0) return '0s'
  const h = Math.floor(seconds / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  const s = seconds % 60
  if (h > 0) return `${h}h ${m}m`
  if (m > 0) return `${m}m ${s}s`
  return `${s}s`
}

/**
 * Returns the total elapsed time (in seconds) for a task,
 * including any currently-running session if status is in_progress.
 */
export function getLiveSeconds(task) {
  let total = task.total_time || 0
  if (task.status === 'in_progress' && task.started_at) {
    const elapsed = Math.floor((Date.now() - new Date(task.started_at).getTime()) / 1000)
    total += elapsed
  }
  return total
}

/**
 * Format a date string to a short locale string.
 * e.g. "Mar 20, 14:35"
 */
export function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Format a date string to just the date portion.
 */
export function formatDateShort(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
