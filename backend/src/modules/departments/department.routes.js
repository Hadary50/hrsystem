const express = require('express');
const router = express.Router();
const ctrl = require('./department.controller');
const { protect, authorize } = require('../../middleware/auth.middleware');

router.use(protect);

router.get('/', ctrl.getAll);
router.get('/stats', ctrl.getStats);
router.get('/:id', ctrl.getById);
router.post('/', authorize('super_admin', 'admin', 'hr'), ctrl.create);
router.put('/:id', authorize('super_admin', 'admin', 'hr'), ctrl.update);
router.delete('/:id', authorize('super_admin', 'admin'), ctrl.delete);

module.exports = router;
