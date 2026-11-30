require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./src/config/db');

const Employee = require('./src/modules/employees/employee.model');
const Attendance = require('./src/modules/attendance/attendance.model');
const Payroll = require('./src/modules/payroll/payroll.model');

const clear = async () => {
  await connectDB();
  console.log('🔗 Connected to database...');

  await Employee.deleteMany({});
  await Attendance.deleteMany({});
  await Payroll.deleteMany({});
  
  console.log('✅ تم مسح جميع الموظفين وسجلات الحضور والمرتبات القديمة بنجاح!');
  process.exit(0);
};

clear().catch((err) => { console.error('❌ Error:', err.message); process.exit(1); });
