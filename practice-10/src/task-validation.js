import { ApiError } from './errors.js';

const allowed = new Set(['title', 'priority', 'categoryId', 'completed']);

export function validateTaskInput(value, { partial = false, categoryIds = new Set() } = {}) {
  const details = Object.create(null);

  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Тело запроса должно быть JSON-объектом.', {
      body: 'Ожидается объект.',
    });
  }

  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) details[key] = 'Неизвестное поле.';
    if (!partial && (key === 'id' || key === 'completed')) {
      details[key] = 'Это поле назначается сервером.';
    }
    if (key === 'id') details[key] = 'Идентификатор нельзя изменять.';
  }

  const required = partial ? [] : ['title', 'priority', 'categoryId'];
  for (const key of required) {
    if (!Object.hasOwn(value, key)) details[key] = 'Обязательное поле.';
  }

  if (partial && Object.keys(value).length === 0) {
    details.body = 'Передайте хотя бы одно поле для изменения.';
  }

  const result = {};

  if (Object.hasOwn(value, 'title')) {
    if (typeof value.title !== 'string') {
      details.title = 'Название должно быть строкой.';
    } else {
      const title = value.title.trim();
      if (title.length < 1 || title.length > 100) {
        details.title = 'Название должно содержать от 1 до 100 символов.';
      } else {
        result.title = title;
      }
    }
  }

  if (Object.hasOwn(value, 'priority')) {
    if (!['low', 'medium', 'high'].includes(value.priority)) {
      details.priority = 'Приоритет должен быть low, medium или high.';
    } else {
      result.priority = value.priority;
    }
  }

  if (Object.hasOwn(value, 'categoryId')) {
    if (!Number.isSafeInteger(value.categoryId) || value.categoryId <= 0) {
      details.categoryId = 'Категория должна быть положительным целым числом.';
    } else if (!categoryIds.has(value.categoryId)) {
      details.categoryId = 'Указанная категория не существует.';
    } else {
      result.categoryId = value.categoryId;
    }
  }

  if (Object.hasOwn(value, 'completed')) {
    if (!partial) {
      details.completed = 'Статус назначается сервером при создании.';
    } else if (typeof value.completed !== 'boolean') {
      details.completed = 'Статус должен иметь логическое значение.';
    } else {
      result.completed = value.completed;
    }
  }

  if (Object.keys(details).length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Данные задачи не прошли проверку.', details);
  }

  return result;
}
