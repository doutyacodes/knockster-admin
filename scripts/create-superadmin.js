const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

async function createSuperAdmin() {
  let connection;

  try {
    // Direct local DB connection (no dotenv)
    connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'knockster',
    });

    console.log('✅ Connected to database');

    // Hash the password
    const password = '123456';
    const hashedPassword = await bcrypt.hash(password, 10);

    console.log('🔐 Password hashed successfully');

    // Check if admin already exists
    const [existingAdmin] = await connection.execute(
      'SELECT * FROM super_admins WHERE email = ?',
      ['testadmin@gmail.com']
    );

    if (existingAdmin.length > 0) {
      console.log('⚠️  Super admin with email testadmin@gmail.com already exists');

      // Update existing admin
      await connection.execute(
        `UPDATE super_admins 
         SET password_hash = ?, 
             is_active = TRUE, 
             is_deleted = FALSE,
             updated_at = NOW()
         WHERE email = ?`,
        [hashedPassword, 'testadmin@gmail.com']
      );

      console.log('✅ Existing super admin updated successfully');
      console.log('');
      console.log('═══════════════════════════════════════════');
      console.log('📧 Email: testadmin@gmail.com');
      console.log('🔑 Password: 123456');
      console.log('═══════════════════════════════════════════');
    } else {
      // Create new super admin
      const [result] = await connection.execute(
        `INSERT INTO super_admins 
         (name, email, phone, password_hash, role, is_active, is_deleted, created_at, updated_at) 
         VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [
          'Test Super Admin',
          'testadmin@gmail.com',
          '+919876543210',
          hashedPassword,
          'SUPERADMIN',
          true,
          false,
        ]
      );

      console.log('✅ Super admin created successfully');
      console.log('');
      console.log('═══════════════════════════════════════════');
      console.log('🎉 Super Admin Account Created!');
      console.log('═══════════════════════════════════════════');
      console.log('👤 Name: Test Super Admin');
      console.log('📧 Email: testadmin@gmail.com');
      console.log('🔑 Password: 123456');
      console.log('📱 Phone: +919876543210');
      console.log('👑 Role: SUPERADMIN');
      console.log(`🆔 ID: ${result.insertId}`);
      console.log('═══════════════════════════════════════════');
      console.log('');
      console.log('⚡ You can now login at: http://localhost:3000/login');
    }

    console.log('');
    console.log('✨ Done!');
  } catch (error) {
    console.error('❌ Error creating super admin:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
      console.log('🔌 Database connection closed');
    }
  }
}

// Run the script
createSuperAdmin();
