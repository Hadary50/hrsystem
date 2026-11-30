require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./src/config/db');

const Employee = require('./src/modules/employees/employee.model');
const Department = require('./src/modules/departments/department.model');
const Attendance = require('./src/modules/attendance/attendance.model');

const seed = async () => {
  await connectDB();
  console.log('🔗 Connected to database...');

  // Clear employees and attendance
  await Employee.deleteMany({});
  await Attendance.deleteMany({});
  console.log('🗑️  Cleared all employees and attendance records');

  // Get existing departments
  const depts = await Department.find({});
  if (depts.length === 0) {
    console.error('❌ No departments found! Run the main seed first: npm run seed');
    process.exit(1);
  }

  const getDept = (index) => depts[index % depts.length]._id;

  const employees = [
    { employeeId: '001', firstName: 'أحمد', lastName: 'محمد', email: 'ahmed@company.com', phone: '01012345678', gender: 'male', department: getDept(0), position: 'مدير الموارد البشرية', hireDate: new Date('2022-01-15'), salary: { basic: 12000, housing: 2000, transport: 1000 }, status: 'active' },
    { employeeId: '002', firstName: 'سارة', lastName: 'علي', email: 'sara@company.com', phone: '01087654321', gender: 'female', department: getDept(1), position: 'مطور برمجيات', hireDate: new Date('2022-03-10'), salary: { basic: 15000, housing: 2500, transport: 1000 }, status: 'active' },
    { employeeId: '003', firstName: 'محمد', lastName: 'إبراهيم', email: 'moh@company.com', phone: '01099887766', gender: 'male', department: getDept(2), position: 'مندوب مبيعات', hireDate: new Date('2022-06-01'), salary: { basic: 8000, transport: 1500 }, status: 'active' },
    { employeeId: '004', firstName: 'فاطمة', lastName: 'حسن', email: 'fatma@company.com', phone: '01055443322', gender: 'female', department: getDept(3), position: 'محاسبة', hireDate: new Date('2021-09-20'), salary: { basic: 10000, housing: 1500, transport: 800 }, status: 'active' },
    { employeeId: '005', firstName: 'عمر', lastName: 'خالد', email: 'omar@company.com', phone: '01033221100', gender: 'male', department: getDept(4), position: 'مسوق رقمي', hireDate: new Date('2023-01-05'), salary: { basic: 9000, transport: 1000 }, status: 'active' },
    { employeeId: '006', firstName: 'نور', lastName: 'أحمد', email: 'nour@company.com', phone: '01078965432', gender: 'female', department: getDept(0), position: 'أخصائية موارد بشرية', hireDate: new Date('2023-04-15'), salary: { basic: 7500, transport: 800 }, status: 'active' },
    { employeeId: '007', firstName: 'يوسف', lastName: 'سامي', email: 'yousef@company.com', phone: '01023456789', gender: 'male', department: getDept(5), position: 'مشرف عمليات', hireDate: new Date('2021-11-01'), salary: { basic: 11000, housing: 2000, transport: 1200 }, status: 'active' },
    { employeeId: '008', firstName: 'ريم', lastName: 'طارق', email: 'reem@company.com', phone: '01045678901', gender: 'female', department: getDept(1), position: 'مصمم واجهات', hireDate: new Date('2023-07-10'), salary: { basic: 8500, transport: 900 }, status: 'active' },
  ];

  for (const emp of employees) {
    await Employee.create(emp);
  }

  console.log('');
  console.log('╔══════════════════════════════════════════╗');
  console.log('║     ✅ تم إضافة 8 موظفين بنجاح!          ║');
  console.log('╠══════════════════════════════════════════╣');
  console.log('║  الأرقام: 001 حتى 008                    ║');
  console.log('║  استخدم هذه الأرقام في ملف البصمة        ║');
  console.log('╚══════════════════════════════════════════╝');

  process.exit(0);
};

seed().catch((err) => { console.error('❌ خطأ:', err.message); process.exit(1); });
