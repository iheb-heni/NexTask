export function createSubtasksDB(db) {
  const getById = (id) =>
    db.prepare('SELECT * FROM subtasks WHERE id = ?').get(id)

  const getByTask = (taskId) =>
    db.prepare('SELECT * FROM subtasks WHERE task_id = ? ORDER BY created_at ASC').all(taskId)

  const create = (data) => {
    const result = db.prepare(
      'INSERT INTO subtasks (task_id, title) VALUES (@task_id, @title)'
    ).run({ task_id: data.task_id, title: data.title })
    return getById(result.lastInsertRowid)
  }

  const update = (id, data) => {
    db.prepare('UPDATE subtasks SET title = ? WHERE id = ?').run(data.title, id)
    return getById(id)
  }

  const toggle = (id) => {
    const sub = getById(id)
    if (!sub) return null
    db.prepare('UPDATE subtasks SET completed = ? WHERE id = ?').run(sub.completed ? 0 : 1, id)
    return getById(id)
  }

  const remove = (id) => {
    db.prepare('DELETE FROM subtasks WHERE id = ?').run(id)
    return { success: true }
  }

  return { getByTask, getById, create, update, toggle, delete: remove }
}
