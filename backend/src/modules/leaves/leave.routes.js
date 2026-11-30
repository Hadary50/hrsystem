const express = require('express');
const router = express.Router();
const ctrl = require('./leave.controller');
const { protect, authorize } = require('../../middleware/auth.middleware');
const { uploadDocument } = require('../../middleware/upload.middleware');

router.use(protect);

router.get('/', ctrl.getAll);
router.post('/request', uploadDocument, ctrl.requestLeave);
router.patch('/:id/status', authorize('super_admin', 'admin', 'hr', 'manager'), ctrl.updateStatus);

module.exports = router;
