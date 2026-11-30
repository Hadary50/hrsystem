const ExcelJS = require('exceljs');
const path = require('path');

async function createTestFile() {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet('نموذج الحضور');
  sheet.columns = [
    { header: 'رقم الموظف (مطلوب)', key: 'empId', width: 20 },
    { header: 'التاريخ (YYYY-MM-DD)', key: 'date', width: 20 },
    { header: 'وقت الحضور (HH:MM)', key: 'checkIn', width: 20 },
    { header: 'وقت الانصراف (HH:MM)', key: 'checkOut', width: 20 },
    { header: 'ملاحظة', key: 'note', width: 25 },
  ];
  
  // Sample row
  sheet.addRow({ empId: 'EMP-0001', date: '2024-08-07', checkIn: '09:00', checkOut: '17:00', note: 'Test record 1' });
  sheet.addRow({ empId: 'EMP-0002', date: '2024-08-07', checkIn: '09:15', checkOut: '17:30', note: 'Test record 2' });
  
  sheet.getRow(1).font = { bold: true };
  
  const filePath = path.join(__dirname, '..', 'test_attendance.xlsx');
  await workbook.xlsx.writeFile(filePath);
  console.log(`Test file created at: ${filePath}`);
}

createTestFile().catch(console.error);
