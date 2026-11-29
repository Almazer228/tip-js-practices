const PRIORITIES = new Set(['low', 'medium', 'high']);

function parseCategoryId(raw) {
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw > 0 ? raw : null;
  }
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

export function validateTaskDraft(draft, categories) {
  const title = typeof draft?.title === 'string' ? draft.title.trim() : '';
  const categoryId = parseCategoryId(draft?.categoryId);
  const priority = draft?.priority;
  const errors = {};

  if (title.length < 1 || title.length > 100) {
    errors.title = 'Название должно содержать от 1 до 100 символов.';
  }
  if (!PRIORITIES.has(priority)) {
    errors.priority = 'Выберите корректный приоритет.';
  }
  if (categoryId === null || !categories.some(category => category.id === categoryId)) {
    errors.categoryId = 'Выберите существующую категорию.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    value: { title, priority, categoryId },
    errors,
  };
}

export function selectTasks(tasks, filters) {
  const query = typeof filters.q === 'string'
    ? filters.q.trim().toLocaleLowerCase('ru-RU')
    : '';

  return tasks.filter(task => {
    if (query && !task.title.toLocaleLowerCase('ru-RU').includes(query)) return false;
    if (filters.completed !== '' && task.completed !== (filters.completed === 'true')) return false;
    if (filters.priority !== '' && task.priority !== filters.priority) return false;
    if (filters.categoryId !== '' && task.categoryId !== Number(filters.categoryId)) return false;
    return true;
  });
}

export function getTaskStats(tasks) {
  const completed = tasks.filter(task => task.completed).length;
  return { total: tasks.length, completed, active: tasks.length - completed };
}

export function addTask(tasks, value, id) {
  if (!Number.isSafeInteger(id) || id <= 0 || tasks.some(task => task.id === id)) {
    throw new TypeError('id должен быть уникальным положительным безопасным целым числом.');
  }
  return [...tasks, { id, ...value, completed: false }];
}

export function updateTask(tasks, id, value) {
  return tasks.map(task => task.id === id
    ? { ...task, ...value, id: task.id, completed: task.completed }
    : task);
}

export function toggleTask(tasks, id) {
  return tasks.map(task => task.id === id
    ? { ...task, completed: !task.completed }
    : task);
}

export function removeTask(tasks, id) {
  return tasks.filter(task => task.id !== id);
}
