require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');

const User = require('../modules/auth/auth.model');
const Department = require('../modules/departments/department.model');
const Employee = require('../modules/employees/employee.model');
const Attendance = require('../modules/attendance/attendance.model');

const departments = [
  { name: 'الموارد البشرية', nameEn: 'Human Resources', color: '#3B82F6', description: 'إدارة شؤون الموظفين' },
  { name: 'تقنية المعلومات', nameEn: 'Information Technology', color: '#8B5CF6', description: 'الدعم التقني والبرمجة' },
  { name: 'المبيعات', nameEn: 'Sales', color: '#10B981', description: 'إدارة المبيعات والعملاء' },
  { name: 'المالية والمحاسبة', nameEn: 'Finance', color: '#F59E0B', description: 'الشؤون المالية والحسابات' },
  { name: 'التسويق', nameEn: 'Marketing', color: '#EF4444', description: 'التسويق والإعلان' },
  { name: 'العمليات', nameEn: 'Operations', color: '#6366F1', description: 'إدارة العمليات اليومية' },
];

const seed = async () => {
  await connectDB();
  console.log('🌱 Starting database seed...');

  // Clear existing data
  await Promise.all([
    User.deleteMany({}),
    Department.deleteMany({}),
    Employee.deleteMany({}),
    Attendance.deleteMany({}),
  ]);
  console.log('🗑️  Cleared existing data');

  // Create departments
  const createdDepts = await Department.insertMany(departments);
  console.log(`✅ Created ${createdDepts.length} departments`);

  // Create users
  const users = [
    { name: 'Super Admin', email: 'admin@erp.com', password: 'admin123', role: 'super_admin', isEmailVerified: true },
    { name: 'مدير الموارد البشرية', email: 'hr@erp.com', password: 'hr1234', role: 'hr', isEmailVerified: true },
    { name: 'مدير المبيعات', email: 'sales@erp.com', password: 'sales1234', role: 'sales', isEmailVerified: true },
    { name: 'المحاسب', email: 'accountant@erp.com', password: 'acc1234', role: 'accountant', isEmailVerified: true },
    { name: 'موظف تجريبي', email: 'emp@erp.com', password: 'emp1234', role: 'employee', isEmailVerified: true },
  ];

  const createdUsers = await Promise.all(users.map(user => User.create(user)));
  console.log(`✅ Created ${createdUsers.length} users`);

  // Create employees
  const employeeData = [
    { firstName: 'أحمد', lastName: 'محمد', email: 'ahmed@company.com', phone: '01012345678', gender: 'male', department: createdDepts[0]._id, position: 'مدير الموارد البشرية', hireDate: new Date('2022-01-15'), salary: { basic: 12000, housing: 2000, transport: 1000, food: 500 }, status: 'active', employmentType: 'full_time', userRef: createdUsers[1]._id },
    { firstName: 'سارة', lastName: 'علي', email: 'sara@company.com', phone: '01087654321', gender: 'female', department: createdDepts[1]._id, position: 'مطور برمجيات', hireDate: new Date('2022-03-10'), salary: { basic: 15000, housing: 2500, transport: 1000 }, status: 'active', employmentType: 'full_time' },
    { firstName: 'محمد', lastName: 'إبراهيم', email: 'moh@company.com', phone: '01099887766', gender: 'male', department: createdDepts[2]._id, position: 'مندوب مبيعات', hireDate: new Date('2022-06-01'), salary: { basic: 8000, transport: 1500 }, status: 'active', employmentType: 'full_time', userRef: createdUsers[2]._id },
    { firstName: 'فاطمة', lastName: 'حسن', email: 'fatma@company.com', phone: '01055443322', gender: 'female', department: createdDepts[3]._id, position: 'محاسبة', hireDate: new Date('2021-09-20'), salary: { basic: 10000, housing: 1500, transport: 800 }, status: 'active', employmentType: 'full_time', userRef: createdUsers[3]._id },
    { firstName: 'عمر', lastName: 'خالد', email: 'omar@company.com', phone: '01033221100', gender: 'male', department: createdDepts[4]._id, position: 'مسوق رقمي', hireDate: new Date('2023-01-05'), salary: { basic: 9000, transport: 1000 }, status: 'active', employmentType: 'full_time' },
    { firstName: 'نور', lastName: 'أحمد', email: 'nour@company.com', phone: '01078965432', gender: 'female', department: createdDepts[0]._id, position: 'أخصائية موارد بشرية', hireDate: new Date('2023-04-15'), salary: { basic: 7500, transport: 800 }, status: 'active', employmentType: 'full_time' },
    { firstName: 'يوسف', lastName: 'سامي', email: 'yousef@company.com', phone: '01023456789', gender: 'male', department: createdDepts[5]._id, position: 'مشرف عمليات', hireDate: new Date('2021-11-01'), salary: { basic: 11000, housing: 2000, transport: 1200 }, status: 'active', employmentType: 'full_time' },
    { firstName: 'ريم', lastName: 'طارق', email: 'reem@company.com', phone: '01045678901', gender: 'female', department: createdDepts[1]._id, position: 'مصمم واجهات', hireDate: new Date('2023-07-10'), salary: { basic: 8500, transport: 900 }, status: 'active', employmentType: 'full_time' },
  ];

  // We must use create() to trigger the pre('save') hook that generates employeeId sequentially
  const createdEmployees = [];
  for (const emp of employeeData) {
    createdEmployees.push(await Employee.create(emp));
  }
  console.log(`✅ Created ${createdEmployees.length} employees`);

  // Create attendance records for last 30 days
  const attendanceRecords = [];
  const now = new Date();
  for (let i = 29; i >= 0; i--) {
    const date = new Date(now);
    date.setDate(date.getDate() - i);
    date.setHours(0, 0, 0, 0);
    const dayOfWeek = date.getDay();
    if (dayOfWeek === 5 || dayOfWeek === 6) continue; // Skip weekends

    for (const emp of createdEmployees) {
      const rand = Math.random();
      let checkIn = null, checkOut = null, status = 'absent';

      if (rand > 0.1) {
        const lateMin = Math.random() > 0.8 ? Math.floor(Math.random() * 45) + 5 : 0;
        const h = 9 + Math.floor(lateMin / 60);
        const m = lateMin % 60;
        checkIn = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        checkOut = Math.random() > 0.05 ? `${16 + Math.floor(Math.random() * 3)}:${String(Math.floor(Math.random() * 60)).padStart(2, '0')}` : null;
        const lateMinutes = Math.max(0, lateMin - 15);
        const outMins = checkOut ? parseInt(checkOut.split(':')[0]) * 60 + parseInt(checkOut.split(':')[1]) : 0;
        const overtimeMinutes = checkOut ? Math.max(0, outMins - 17 * 60) : 0;
        const inMins = h * 60 + m;
        status = lateMinutes > 0 ? 'late' : (checkOut && (outMins - inMins) < 240 ? 'half_day' : 'present');

        attendanceRecords.push({
          employee: emp._id,
          date,
          checkIn,
          checkOut,
          status,
          lateMinutes,
          overtimeMinutes,
          workingHours: checkOut ? outMins - inMins : 0,
          source: 'system',
        });
      }
    }
  }

  await Attendance.insertMany(attendanceRecords);
  console.log(`✅ Created ${attendanceRecords.length} attendance records`);

  console.log('');
  console.log('╔══════════════════════════════════════════════════╗');
  console.log('║           🎉 Seed Completed Successfully!          ║');
  console.log('╠══════════════════════════════════════════════════╣');
  console.log('║  Super Admin : admin@erp.com / admin123            ║');
  console.log('║  HR Manager  : hr@erp.com / hr1234                 ║');
  console.log('║  Sales       : sales@erp.com / sales1234           ║');
  console.log('║  Accountant  : accountant@erp.com / acc1234        ║');
  console.log('║  Employee    : emp@erp.com / emp1234                ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log('');

  process.exit(0);
};

seed().catch((err) => { console.error(err); process.exit(1); });
