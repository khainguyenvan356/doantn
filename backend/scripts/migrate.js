import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import pg from 'pg';

const { Pool } = pg;
if (!process.env.DATABASE_URL) {
  console.error('Thiếu DATABASE_URL. Hãy sao chép .env.example thành .env và điền thông tin PostgreSQL.');
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  const schema = await readFile(resolve('db/schema.sql'), 'utf8');
  const seed = await readFile(resolve('db/seed.sql'), 'utf8');
  await client.query(schema);
  await client.query(seed);
  console.log('Đã tạo schema và dữ liệu mẫu Lube Center.');
} catch (error) {
  console.error('Không thể chạy migration:', error.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
