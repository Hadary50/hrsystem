const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const moment = require('moment');

// Function to reverse Arabic text for PDFKit (since PDFKit doesn't support RTL properly)
// In a real production app we'd use pdfmake or puppeteer, but we'll use a basic approach here
const reverseArabic = (text) => {
  if (!text) return '';
  const arabicRegex = /[\u0600-\u06FF]/;
  if (!arabicRegex.test(text)) return text;
  return text.split(' ').reverse().join(' '); 
};

exports.generatePayslipPDF = async (payroll) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50, size: 'A4' });
      
      const fileName = `payslip_${payroll.employee.employeeId}_${payroll.month}_${payroll.year}.pdf`;
      const dirPath = path.join(__dirname, '..', '..', 'uploads', 'payslips');
      if (!fs.existsSync(dirPath)) fs.mkdirSync(dirPath, { recursive: true });
      
      const filePath = path.join(dirPath, fileName);
      const writeStream = fs.createWriteStream(filePath);
      
      doc.pipe(writeStream);

      // We'll use default fonts for English, but for Arabic in pdfkit it requires custom fonts.
      // To simplify this setup without external font files, we'll output English labels with values.

      // Header
      doc.fontSize(20).text('PAYSLIP', { align: 'center' });
      doc.moveDown();
      doc.fontSize(12).text(`Company: El Salam Company`, { align: 'left' });
      doc.text(`Month/Year: ${payroll.month}/${payroll.year}`, { align: 'left' });
      doc.text(`Date Generated: ${moment().format('YYYY-MM-DD')}`, { align: 'left' });
      
      doc.moveDown();
      doc.rect(50, doc.y, 500, 1).fill('#cccccc');
      doc.moveDown(2);

      // Employee Info
      doc.fontSize(14).fillColor('#333333').text('Employee Details');
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor('#000000');
      doc.text(`Name: ${payroll.employee.firstName} ${payroll.employee.lastName}`);
      doc.text(`ID: ${payroll.employee.employeeId}`);
      doc.text(`Department: ${payroll.employee.department?.nameEn || 'N/A'}`);
      doc.text(`Position: ${payroll.employee.position}`);

      doc.moveDown();
      doc.rect(50, doc.y, 500, 1).fill('#cccccc');
      doc.moveDown(2);

      // Financials - Table Layout
      const tableTop = doc.y;
      
      // Earnings Column
      doc.fontSize(14).fillColor('#10b981').text('Earnings', 50, tableTop);
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor('#000000');
      doc.text(`Basic Salary: ${payroll.basicSalary} ${payroll.currency}`, 50);
      doc.text(`Housing: ${payroll.housingAllowance} ${payroll.currency}`, 50);
      doc.text(`Transport: ${payroll.transportAllowance} ${payroll.currency}`, 50);
      doc.text(`Overtime Bonus: ${payroll.overtimeBonus} ${payroll.currency}`, 50);
      if(payroll.commission > 0) doc.text(`Commission: ${payroll.commission} ${payroll.currency}`, 50);
      if(payroll.otherAllowances > 0) doc.text(`Other: ${payroll.otherAllowances} ${payroll.currency}`, 50);
      
      doc.moveDown();
      doc.font('Helvetica-Bold').text(`Total Earnings: ${payroll.totalEarnings} ${payroll.currency}`, 50);
      doc.font('Helvetica');

      // Deductions Column
      doc.fontSize(14).fillColor('#ef4444').text('Deductions', 300, tableTop);
      doc.moveDown(0.5);
      doc.fontSize(10).fillColor('#000000');
      doc.text(`Late Deduction: ${payroll.lateDeduction} ${payroll.currency}`, 300);
      doc.text(`Absence: ${payroll.absenceDeduction} ${payroll.currency}`, 300);
      doc.text(`Insurance: ${payroll.insurance} ${payroll.currency}`, 300);
      doc.text(`Tax: ${payroll.tax} ${payroll.currency}`, 300);
      if(payroll.loans > 0) doc.text(`Loans: ${payroll.loans} ${payroll.currency}`, 300);
      if(payroll.otherDeductions > 0) doc.text(`Other: ${payroll.otherDeductions} ${payroll.currency}`, 300);
      
      doc.moveDown();
      doc.font('Helvetica-Bold').text(`Total Deductions: ${payroll.totalDeductions} ${payroll.currency}`, 300);
      doc.font('Helvetica');

      doc.moveDown(3);
      doc.rect(50, doc.y, 500, 1).fill('#cccccc');
      doc.moveDown(1);

      // Net Pay
      doc.fontSize(16).fillColor('#000000').font('Helvetica-Bold')
         .text(`NET PAY: ${payroll.netSalary} ${payroll.currency}`, { align: 'center' });
      
      doc.moveDown(4);
      doc.fontSize(10).font('Helvetica').fillColor('#888888').text('This is a computer generated document. No signature is required.', { align: 'center' });

      doc.end();

      writeStream.on('finish', () => {
        resolve(`/uploads/payslips/${fileName}`);
      });
      writeStream.on('error', reject);
    } catch (error) {
      reject(error);
    }
  });
};
