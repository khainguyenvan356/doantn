const { hash } = require('bcryptjs');
const { Pool } = require('pg');

async function createAdmin() {
  const { ADMIN_EMAIL, ADMIN_PHONE, ADMIN_PASSWORD, DATABASE_URL } = process.env;
  const email = ADMIN_EMAIL?.trim().toLowerCase();
  if (!DATABASE_URL || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      || !/^[0-9+()\s-]{9,20}$/.test(ADMIN_PHONE || '')
      || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12 || Buffer.byteLength(ADMIN_PASSWORD, 'utf8') > 72) {
    throw new Error('Cần DATABASE_URL, ADMIN_EMAIL, ADMIN_PHONE hợp lệ và ADMIN_PASSWORD dài ít nhất 12 ký tự, tối đa 72 byte.');
  }

  const pool = new Pool({ connectionString: DATABASE_URL });
  try {
    const result = await pool.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'ADMIN')
       ON CONFLICT DO NOTHING`,
      ['Quản trị Lube Center', email, ADMIN_PHONE.trim(), await hash(ADMIN_PASSWORD, 12)],
    );
    if (!result.rowCount) throw new Error('Email hoặc số điện thoại đã được sử dụng. Không có tài khoản nào bị thay đổi.');
    console.log('Đã tạo tài khoản quản trị.');
  } finally {
    await pool.end();
  }
}

createAdmin().catch(error => {
  console.error(error.code ? 'Không thể tạo quản trị viên trong database.' : error.message);
  process.exitCode = 1;
});
