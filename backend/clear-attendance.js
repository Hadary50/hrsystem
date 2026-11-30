require('dotenv').config();
const connectDB = require('./src/config/db');
const Attendance = require('./src/modules/attendance/attendance.model');

const clear = async () => {
  await connectDB();
  const result = await Attendance.deleteMany({});
  console.log(`✅ تم مسح ${result.deletedCount} سجل حضور بنجاح`);
  process.exit(0);
};

clear().catch((err) => { console.error('❌ خطأ:', err.message); process.exit(1); });
