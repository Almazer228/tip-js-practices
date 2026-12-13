import { readFile } from 'node:fs/promises';
import { Pool } from 'pg';

const connectionString = process.env.DATABASE_URL?.trim();

if (!connectionString) {
  throw new Error('Для подготовки базы требуется DATABASE_URL.');
}

const pool = new Pool({
  connectionString,
  max: 1,
  connectionTimeoutMillis: 5000,
});

try {
  const client = await pool.connect();

  try {
    const result = await client.query(`
      SELECT
        to_regclass('public.categories') IS NOT NULL AS has_categories,
        to_regclass('public.tasks') IS NOT NULL AS has_tasks
    `);

    const { has_categories, has_tasks } = result.rows[0];

    if (has_categories && has_tasks) {
      console.log('Схема PostgreSQL уже существует. Повторное создание пропущено.');
    } else if (has_categories || has_tasks) {
      throw new Error('Обнаружена неполная схема PostgreSQL. Проверьте состояние учебной базы.');
    } else {
      const schema = await readFile(new URL('../sql/01_schema.sql', import.meta.url), 'utf8');
      const seed = await readFile(new URL('../sql/02_seed.sql', import.meta.url), 'utf8');

      await client.query('BEGIN');

      try {
        await client.query(schema);
        await client.query(seed);
        await client.query('COMMIT');

        console.log('Схема и исходные данные PostgreSQL подготовлены.');
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
