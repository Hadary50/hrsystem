const express = require('express');
const router = express.Router();
const ctrl = require('./attendance.controller');
const { protect, authorize } = require('../../middleware/auth.middleware');
const { uploadExcel, uploadMdb } = require('../../middleware/upload.middleware');

router.use(protect);

router.get('/', ctrl.getAll);
router.get('/stats', ctrl.getStats);
router.get('/export/excel', ctrl.exportExcel);
router.get('/template/excel', ctrl.getExcelTemplate);
router.get('/employee/:employeeId', ctrl.getByEmployee);

router.post('/checkin', ctrl.checkIn);
router.post('/checkout', ctrl.checkOut);
router.post('/record', authorize('super_admin', 'admin', 'hr', 'manager'), ctrl.createOrUpdate);
router.post('/import', authorize('super_admin', 'admin', 'hr', 'manager', 'accountant'), uploadExcel, ctrl.importExcel);
router.post('/import-test', uploadExcel, ctrl.importExcel); // test route without role check
router.post('/import-mdb', authorize('super_admin', 'admin', 'hr', 'manager', 'accountant'), uploadMdb, ctrl.importMdb);

module.exports = router;
