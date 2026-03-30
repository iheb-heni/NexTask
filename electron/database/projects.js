export function createProjectsDB(db) {
  const getAll = () =>
    db.prepare(`
      SELECT
        p.*,
        COUNT(DISTINCT t.id)                                    AS task_count,
        SUM(CASE WHEN t.status = 'done'        THEN 1 ELSE 0 END) AS done_count,
        SUM(CASE WHEN t.status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress_count
      FROM projects p
      LEFT JOIN tasks t ON t.project_id = p.id
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `).all()

  const getById = (id) =>
    db.prepare('SELECT * FROM projects WHERE id = ?').get(id)

  const create = (data) => {
    const result = db.prepare(`
      INSERT INTO projects (name, description, color)
      VALUES (@name, @description, @color)
    `).run({
      name: data.name,
      description: data.description || '',
      color: data.color || '#3b82f6',
    })
    return getById(result.lastInsertRowid)
  }

  const update = (id, data) => {
    db.prepare(`
      UPDATE projects
      SET name = @name, description = @description, color = @color,
          updated_at = datetime('now')
      WHERE id = @id
    `).run({ name: data.name, description: data.description, color: data.color, id })
    return getById(id)
  }

  const remove = (id) => {
    db.prepare('DELETE FROM projects WHERE id = ?').run(id)
    return { success: true }
  }

  const getStats = (id) =>
    db.prepare(`
      SELECT
        COUNT(*)                                                AS total,
        SUM(CASE WHEN status = 'todo'        THEN 1 ELSE 0 END) AS todo,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress,
        SUM(CASE WHEN status = 'paused'      THEN 1 ELSE 0 END) AS paused,
        SUM(CASE WHEN status = 'blocked'     THEN 1 ELSE 0 END) AS blocked,
        SUM(CASE WHEN status = 'done'        THEN 1 ELSE 0 END) AS done,
        COALESCE(SUM(total_time), 0)                            AS total_time
      FROM tasks
      WHERE project_id = ?
    `).get(id)

  return { getAll, getById, create, update, delete: remove, getStats }
}
