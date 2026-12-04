const express = require('express');
const router = express.Router();
const ctrl = require('./reports.controller');
const { protect, authorize } = require('../../middleware/auth.middleware');

router.use(protect);
router.use(authorize('super_admin', 'admin', 'hr', 'accountant', 'manager'));

router.get('/employees', ctrl.employeesReport);
router.get('/attendance', ctrl.attendanceReport);
router.get('/payroll', ctrl.payrollReport);
router.get('/leaves', ctrl.leavesReport);
router.get('/turnover', ctrl.turnoverReport);

module.exports = router;
