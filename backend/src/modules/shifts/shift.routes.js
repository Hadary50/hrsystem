const express = require('express');
const router = express.Router();
const ctrl = require('./shift.controller');
const { protect, authorize } = require('../../middleware/auth.middleware');

router.use(protect);

router.get('/', ctrl.getAll);
router.post('/', authorize('super_admin', 'admin', 'hr'), ctrl.create);
router.put('/:id', authorize('super_admin', 'admin', 'hr'), ctrl.update);
router.delete('/:id', authorize('super_admin', 'admin', 'hr'), ctrl.delete);

module.exports = router;
