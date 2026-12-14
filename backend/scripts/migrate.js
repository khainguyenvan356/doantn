const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { Pool } = require('pg');

async function migrate() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Thiếu DATABASE_URL. Hãy điền thông tin PostgreSQL trong file backend/.env.');
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const schema = await readFile(resolve('db/schema.sql'), 'utf8');
    const seed = await readFile(resolve('db/seed.sql'), 'utf8');
    await pool.query(schema);
    await pool.query(seed);
    await pool.query(await readFile(resolve('db/seed-lubricants.sql'), 'utf8'));
    await pool.query(await readFile(resolve('db/seed-lubricant-brands.sql'), 'utf8'));
    console.log('Đã tạo schema và nạp dữ liệu mẫu Lube Center.');
  } finally {
    await pool.end();
  }
}

migrate().catch(error => {
  console.error('Không thể chạy migration:', error.message);
  process.exitCode = 1;
});
