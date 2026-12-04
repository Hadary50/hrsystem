const express = require('express');
const router = express.Router();
const ctrl = require('./payroll.controller');
const { protect, authorize } = require('../../middleware/auth.middleware');

router.use(protect);

router.get('/', authorize('super_admin', 'admin', 'hr', 'accountant'), ctrl.getAll);
router.post('/generate', authorize('super_admin', 'admin', 'hr', 'accountant'), ctrl.generate);
router.patch('/:id/status', authorize('super_admin', 'admin', 'hr', 'accountant'), ctrl.updateStatus);
router.put('/:id', authorize('super_admin', 'admin', 'hr', 'accountant'), ctrl.update);
router.delete('/:id', authorize('super_admin', 'admin', 'hr', 'accountant'), ctrl.delete);

module.exports = router;
