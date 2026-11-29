import { useState } from 'react';
import { validateTaskDraft } from '../domain/task-service.js';

export default function TaskForm({ categories, initialTask = null, onSave, onCancel }) {
  const [draft, setDraft] = useState(() => ({
    title: initialTask?.title ?? '',
    priority: initialTask?.priority ?? 'medium',
    categoryId: String(initialTask?.categoryId ?? categories[0]?.id ?? ''),
  }));
  const [errors, setErrors] = useState({});

  function change(event) {
    setDraft(previous => ({ ...previous, [event.target.name]: event.target.value }));
  }

  function submit(event) {
    event.preventDefault();
    const result = validateTaskDraft(draft, categories);
    setErrors(result.errors);
    if (result.valid) onSave(result.value);
  }

  return (
    <section aria-label="Форма задачи">
      <h2>{initialTask ? 'Редактирование задачи' : 'Новая задача'}</h2>
      <form onSubmit={submit} noValidate>
        <label htmlFor="task-title">Название</label>
        <input id="task-title" name="title" value={draft.title} onChange={change}
          maxLength={100} aria-invalid={Boolean(errors.title)} />
        {errors.title && <p className="error">{errors.title}</p>}

        <label htmlFor="task-priority">Приоритет</label>
        <select id="task-priority" name="priority" value={draft.priority} onChange={change}>
          <option value="low">Низкий</option>
          <option value="medium">Средний</option>
          <option value="high">Высокий</option>
        </select>
        {errors.priority && <p className="error">{errors.priority}</p>}

        <label htmlFor="task-category">Категория</label>
        <select id="task-category" name="categoryId" value={draft.categoryId} onChange={change}>
          {categories.map(category => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
        {errors.categoryId && <p className="error">{errors.categoryId}</p>}

        <button type="submit">Сохранить</button>
        {initialTask && <button type="button" onClick={onCancel}>Отмена</button>}
      </form>
    </section>
  );
}
