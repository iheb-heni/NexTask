export function createTasksDB(db) {
  const baseSelect = `
    SELECT
      t.*,
      COUNT(DISTINCT s.id)                                        AS subtask_count,
      SUM(CASE WHEN s.completed = 1 THEN 1 ELSE 0 END)           AS subtask_done,
      COUNT(DISTINCT c.id)                                        AS comment_count
    FROM tasks t
    LEFT JOIN subtasks s ON s.task_id = t.id
    LEFT JOIN comments c ON c.task_id = t.id
  `

  const getByProject = (projectId) =>
    db.prepare(`
      ${baseSelect}
      WHERE t.project_id = ?
      GROUP BY t.id
      ORDER BY
        CASE t.status
          WHEN 'in_progress' THEN 0
          WHEN 'todo'        THEN 1
          WHEN 'paused'      THEN 2
          WHEN 'blocked'     THEN 3
          WHEN 'done'        THEN 4
        END,
        CASE t.priority WHEN 'high' THEN 0 WHEN 'medium' THEN 1 ELSE 2 END,
        t.created_at DESC
    `).all(projectId)

  const getById = (id) =>
    db.prepare(`
      ${baseSelect}
      WHERE t.id = ?
      GROUP BY t.id
    `).get(id)

  const create = (data) => {
    const result = db.prepare(`
      INSERT INTO tasks (project_id, title, description, status, priority)
      VALUES (@project_id, @title, @description, @status, @priority)
    `).run({
      project_id: data.project_id,
      title: data.title,
      description: data.description || '',
      status: data.status || 'todo',
      priority: data.priority || 'medium',
    })
    return getById(result.lastInsertRowid)
  }

  const update = (id, data) => {
    db.prepare(`
      UPDATE tasks
      SET title = @title, description = @description, priority = @priority,
          updated_at = datetime('now')
      WHERE id = @id
    `).run({ title: data.title, description: data.description, priority: data.priority, id })
    return getById(id)
  }

  /**
   * Status transition with automatic time tracking:
   *   todo / blocked  → no time started
   *   in_progress     → record started_at
   *   paused          → accumulate (now - started_at) into total_time, clear started_at
   *   done            → accumulate remaining time, set ended_at, clear started_at
   */
  const updateStatus = (id, newStatus) => {
    const task = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id)
    if (!task) return null

    const now = new Date().toISOString()
    const nowMs = Date.now()

    const fields = { status: newStatus, id }

    if (newStatus === 'in_progress') {
      // Start the timer (overwrite any stale started_at)
      fields.started_at = now
    } else if (newStatus === 'paused' || newStatus === 'todo' || newStatus === 'blocked') {
      // Accumulate elapsed time if timer was running
      if (task.started_at) {
        const elapsed = Math.floor((nowMs - new Date(task.started_at).getTime()) / 1000)
        fields.total_time = (task.total_time || 0) + elapsed
      }
      fields.started_at = null
    } else if (newStatus === 'done') {
      if (task.started_at) {
        const elapsed = Math.floor((nowMs - new Date(task.started_at).getTime()) / 1000)
        fields.total_time = (task.total_time || 0) + elapsed
      }
      fields.ended_at = now
      fields.started_at = null
    }

    // Build SET clause dynamically based on which fields changed
    const setClauses = ["status = @status", "updated_at = datetime('now')"]
    if ('started_at' in fields) setClauses.push('started_at = @started_at')
    if ('ended_at'   in fields) setClauses.push('ended_at = @ended_at')
    if ('total_time' in fields) setClauses.push('total_time = @total_time')

    db.prepare(`UPDATE tasks SET ${setClauses.join(', ')} WHERE id = @id`).run(fields)
    return getById(id)
  }

  const remove = (id) => {
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id)
    return { success: true }
  }

  return { getByProject, getById, create, update, updateStatus, delete: remove }
}
