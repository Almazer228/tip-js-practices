-- Вариант 1. Невыполненные задачи категории «Учёба».
SELECT
  t.id,
  t.title,
  t.completed,
  t.priority,
  c.name AS category_name
FROM public.tasks AS t
JOIN public.categories AS c ON c.id = t.category_id
WHERE t.completed = false
  AND c.name = 'Учёба'
ORDER BY t.id;
-- Ожидаемые id на исходном наборе: 7, 13.
