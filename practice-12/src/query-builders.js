import { notImplemented } from './errors.js';

export const taskColumns = `
  id,
  title,
  completed,
  priority,
  category_id AS "categoryId"`;

export function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function buildListTasksQuery(filters) {
  const conditions = [];
  const values = [];

  if (filters.completed !== null) {
    values.push(filters.completed);
    conditions.push(`completed = $${values.length}`);
  }
  if (filters.priority !== null) {
    values.push(filters.priority);
    conditions.push(`priority = $${values.length}`);
  }
  if (filters.categoryId !== null) {
    values.push(filters.categoryId);
    conditions.push(`category_id = $${values.length}`);
  }
  if (filters.q !== '') {
    values.push(`%${escapeLikePattern(filters.q)}%`);
    conditions.push(`title ILIKE $${values.length} ESCAPE '\\'`);
  }

  const where = conditions.length ? ` WHERE ${conditions.join(' AND ')}` : '';
  return {
    text: `SELECT ${taskColumns} FROM public.tasks${where} ORDER BY id`,
    values,
  };
}

export function buildUpdateTaskQuery(id, changes) {
  const fields = [
    ['title', 'title'],
    ['completed', 'completed'],
    ['priority', 'priority'],
    ['categoryId', 'category_id'],
  ];
  const values = [];
  const sets = [];

  for (const [property, column] of fields) {
    if (Object.hasOwn(changes, property)) {
      values.push(changes[property]);
      sets.push(`${column} = $${values.length}`);
    }
  }

  if (sets.length === 0) {
    throw new Error('Не переданы поля для изменения.');
  }

  values.push(id);
  return {
    text: `UPDATE public.tasks SET ${sets.join(', ')} WHERE id = $${values.length} RETURNING ${taskColumns}`,
    values,
  };
}
