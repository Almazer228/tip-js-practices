import { useState } from 'react';
import { tasks as initialTasks, categories } from './data.js';
import { createInitialFilters } from './variant.js';
import {
  selectTasks, getTaskStats, addTask, updateTask, toggleTask, removeTask,
} from './domain/task-service.js';
import TaskForm from './components/TaskForm.jsx';
import TaskFilters from './components/TaskFilters.jsx';
import TaskList from './components/TaskList.jsx';
import TaskStats from './components/TaskStats.jsx';

export default function App() {
  const [tasks, setTasks] = useState(() => initialTasks.map(task => ({ ...task })));
  const [filters, setFilters] = useState(createInitialFilters);
  const [editingId, setEditingId] = useState(null);
  const [notice, setNotice] = useState('');

  const visibleTasks = selectTasks(tasks, filters);
  const stats = getTaskStats(tasks);
  const editingTask = tasks.find(task => task.id === editingId) ?? null;

  function saveTask(value) {
    if (editingTask) {
      setTasks(previous => updateTask(previous, editingTask.id, value));
      setNotice('Изменения сохранены.');
    } else {
      const nextId = Math.max(0, ...tasks.map(task => task.id)) + 1;
      setTasks(previous => addTask(previous, value, nextId));
      setNotice('Задача создана.');
    }
    setEditingId(null);
  }

  function handleToggle(id) {
    setTasks(previous => toggleTask(previous, id));
    setNotice('Статус задачи изменён.');
  }

  function handleDelete(id) {
    const task = tasks.find(item => item.id === id);
    if (!task || !window.confirm(`Удалить задачу «${task.title}»?`)) return;
    setTasks(previous => removeTask(previous, id));
    if (editingId === id) setEditingId(null);
    setNotice('Задача удалена.');
  }

  return (
    <main>
      <h1>Менеджер задач</h1>
      <p>Практическая работа №7. Данные хранятся в состоянии React.</p>
      <p role="status">{notice || `Задач: ${tasks.length}; категорий: ${categories.length}.`}</p>
      <TaskStats stats={stats} />
      <TaskFilters filters={filters} categories={categories} onChange={setFilters} />
      <TaskForm
        key={editingId ?? 'new'}
        categories={categories}
        initialTask={editingTask}
        onSave={saveTask}
        onCancel={() => setEditingId(null)}
      />
      <TaskList
        tasks={visibleTasks}
        categories={categories}
        onToggle={handleToggle}
        onEdit={task => setEditingId(task.id)}
        onDelete={handleDelete}
      />
    </main>
  );
}
