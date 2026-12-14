const { Pool } = require('pg');
const { hash } = require('bcryptjs');

const demoPassword = process.env.SEED_CUSTOMER_PASSWORD || 'Customer123!';
const customers = [
  {
    fullName: 'Nguyễn Minh Anh',
    email: 'minh.anh@example.com',
    phone: '0901000001',
    address: '12 Nguyễn Huệ, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh',
  },
  {
    fullName: 'Trần Quốc Bảo',
    email: 'quoc.bao@example.com',
    phone: '0901000002',
    address: '85 Lê Lợi, Phường Bến Thành, Quận 1, TP. Hồ Chí Minh',
  },
  {
    fullName: 'Lê Thu Hà',
    email: 'thu.ha@example.com',
    phone: '0901000003',
    address: '24 Điện Biên Phủ, Phường Đa Kao, Quận 1, TP. Hồ Chí Minh',
  },
];

async function seedCustomers() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Thiếu DATABASE_URL. Hãy điền thông tin PostgreSQL trong backend/.env.');
  }
  if (demoPassword.length < 8) {
    throw new Error('SEED_CUSTOMER_PASSWORD phải có ít nhất 8 ký tự.');
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    const passwordHash = await hash(demoPassword, 12);
    let inserted = 0;
    for (const customer of customers) {
      const result = await pool.query(
        `INSERT INTO users (full_name,email,phone,password_hash,address,role)
         VALUES ($1,lower($2),$3,$4,$5,'CUSTOMER')
         ON CONFLICT DO NOTHING
         RETURNING id`,
        [customer.fullName, customer.email, customer.phone, passwordHash, customer.address],
      );
      inserted += result.rowCount;
    }
    console.log(`Đã thêm ${inserted} tài khoản khách hàng mẫu; bỏ qua ${customers.length - inserted} tài khoản đã tồn tại.`);
  } finally {
    await pool.end();
  }
}

seedCustomers().catch(error => {
  console.error('Không thể seed khách hàng:', error.message);
  process.exitCode = 1;
});
