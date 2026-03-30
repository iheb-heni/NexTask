export function createCommentsDB(db) {
  const getById = (id) =>
    db.prepare('SELECT * FROM comments WHERE id = ?').get(id)

  const getByTask = (taskId) =>
    db.prepare('SELECT * FROM comments WHERE task_id = ? ORDER BY created_at ASC').all(taskId)

  const create = (data) => {
    const result = db.prepare(
      'INSERT INTO comments (task_id, content) VALUES (@task_id, @content)'
    ).run({ task_id: data.task_id, content: data.content })
    return getById(result.lastInsertRowid)
  }

  const remove = (id) => {
    db.prepare('DELETE FROM comments WHERE id = ?').run(id)
    return { success: true }
  }

  return { getByTask, getById, create, delete: remove }
}
