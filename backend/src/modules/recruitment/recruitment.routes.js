const express = require('express');
const router = express.Router();
const ctrl = require('./recruitment.controller');
const { protect, authorize } = require('../../middleware/auth.middleware');
const { uploadDocument } = require('../../middleware/upload.middleware');

// Public route for candidates to apply
router.post('/apply', uploadDocument, ctrl.apply);

router.use(protect);

router.get('/jobs', ctrl.getJobs);
router.post('/jobs', authorize('super_admin', 'admin', 'hr'), ctrl.createJob);
router.patch('/jobs/:id/status', authorize('super_admin', 'admin', 'hr'), ctrl.updateJobStatus);

router.get('/applicants', authorize('super_admin', 'admin', 'hr', 'manager'), ctrl.getApplicants);
router.patch('/applicants/:id', authorize('super_admin', 'admin', 'hr', 'manager'), ctrl.updateApplicantStatus);

module.exports = router;
