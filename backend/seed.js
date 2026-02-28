require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const connectDB = require('./config/db');

const seedDB = async () => {
  try {
    await connectDB();

    // Check if HR user already exists
    const existingHR = await User.findOne({ role: 'HR' });
    if (existingHR) {
      console.log('✅ HR user already exists:', existingHR.email);
      console.log('');
      console.log('If you want to reseed, drop the database first:');
      console.log('  Run: npm run seed:fresh');
      process.exit(0);
    }

    // Create default HR user
    const hrUser = await User.create({
      name: process.env.DEFAULT_HR_NAME || 'HR Administrator',
      email: process.env.DEFAULT_HR_EMAIL || 'hr@company.com',
      password: process.env.DEFAULT_HR_PASSWORD || 'HrAdmin@123',
      role: 'HR',
      department: 'Human Resources',
    });

    console.log('');
    console.log('══════════════════════════════════════════════════');
    console.log('  ✅ DEFAULT HR USER CREATED');
    console.log('══════════════════════════════════════════════════');
    console.log(`  Email:    ${hrUser.email}`);
    console.log(`  Password: ${process.env.DEFAULT_HR_PASSWORD || 'HrAdmin@123'}`);
    console.log(`  Role:     HR`);
    console.log('══════════════════════════════════════════════════');
    console.log('');
    console.log('NEXT STEPS:');
    console.log('  1. Login as HR');
    console.log('  2. Go to User Management');
    console.log('  3. Create a Manager (set role = MANAGER)');
    console.log('  4. Create an Employee (set role = EMPLOYEE,');
    console.log('     set Reporting Manager = the manager you created,');
    console.log('     optionally set Assigned Approver)');
    console.log('  5. Login as Employee → Apply Leave');
    console.log('  6. Login as Manager → Approve the leave');
    console.log('  7. Login as HR → Final approve');
    console.log('');

    process.exit(0);
  } catch (error) {
    console.error('❌ Seed error:', error.message);
    process.exit(1);
  }
};

seedDB();