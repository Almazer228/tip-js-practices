import { ApiError } from './errors.js';

const ALLOWED_FILTERS = new Set(['completed', 'priority', 'categoryId', 'q']);
const ALLOWED_PRIORITIES = new Set(['low', 'medium', 'high']);

function invalidQuery(message) {
  throw new ApiError(400, 'INVALID_QUERY', message);
}

export function parsePositiveId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isSafeInteger(value) ? value : null;
}

export function parseFilters(searchParams) {
  for (const name of searchParams.keys()) {
    if (!ALLOWED_FILTERS.has(name)) {
      invalidQuery(`Неизвестный параметр: ${name}.`);
    }
  }

  for (const name of ALLOWED_FILTERS) {
    if (searchParams.getAll(name).length > 1) {
      invalidQuery(`Параметр ${name} нельзя повторять.`);
    }
  }

  const filters = {
    completed: null,
    priority: null,
    categoryId: null,
    q: '',
  };

  if (searchParams.has('completed')) {
    const value = searchParams.get('completed');
    if (value !== 'true' && value !== 'false') {
      invalidQuery('completed должен быть true или false.');
    }
    filters.completed = value === 'true';
  }

  if (searchParams.has('priority')) {
    const value = searchParams.get('priority');
    if (!ALLOWED_PRIORITIES.has(value)) {
      invalidQuery('priority должен быть low, medium или high.');
    }
    filters.priority = value;
  }

  if (searchParams.has('categoryId')) {
    const value = parsePositiveId(searchParams.get('categoryId'));
    if (value === null) {
      invalidQuery('categoryId должен быть положительным целым числом.');
    }
    filters.categoryId = value;
  }

  if (searchParams.has('q')) {
    filters.q = searchParams.get('q').trim();
    if (filters.q.length > 100) {
      invalidQuery('q не должен превышать 100 символов.');
    }
  }

  return filters;
}
