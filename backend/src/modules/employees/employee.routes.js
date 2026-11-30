const express = require('express');
const router = express.Router();
const ctrl = require('./employee.controller');
const { protect, authorize } = require('../../middleware/auth.middleware');
const { uploadPhoto, uploadDocument, uploadExcel } = require('../../middleware/upload.middleware');

router.use(protect);

router.get('/', ctrl.getAll);
router.get('/stats', ctrl.getStats);
router.get('/export/excel', ctrl.exportExcel);
router.get('/:id', ctrl.getById);

router.post('/import', authorize('super_admin', 'admin', 'hr'), uploadExcel, ctrl.importExcel);
router.get('/template/excel', ctrl.getExcelTemplate);

router.post('/', authorize('super_admin', 'admin', 'hr'), uploadPhoto, ctrl.create);
router.put('/:id', authorize('super_admin', 'admin', 'hr'), uploadPhoto, ctrl.update);
router.delete('/:id', authorize('super_admin', 'admin'), ctrl.delete);
router.post('/:id/documents', authorize('super_admin', 'admin', 'hr'), uploadDocument, ctrl.uploadDocument);

module.exports = router;
