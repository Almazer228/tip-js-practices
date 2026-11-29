const priorities = { low: 'Низкий', medium: 'Средний', high: 'Высокий' };

export default function TaskItem({ task, categoryName, onToggle, onEdit, onDelete }) {
  return (
    <li>
      <strong>{task.title}</strong>
      <p>Статус: {task.completed ? 'Выполнена' : 'В работе'}</p>
      <p>Приоритет: {priorities[task.priority]}</p>
      <p>Категория: {categoryName}</p>
      <button type="button" onClick={() => onToggle(task.id)}>
        {task.completed ? 'Вернуть в работу' : 'Выполнить'}
      </button>
      <button type="button" onClick={() => onEdit(task)}>Редактировать</button>
      <button type="button" onClick={() => onDelete(task.id)}>Удалить</button>
    </li>
  );
}
