const express = require('express');
const router = express.Router();
const ctrl = require('./performance.controller');
const { protect, authorize } = require('../../middleware/auth.middleware');

router.use(protect);

router.get('/goals', ctrl.getGoals);
router.post('/goals', authorize('super_admin', 'admin', 'hr', 'manager'), ctrl.createGoal);
router.patch('/goals/:id', ctrl.updateGoalProgress);

router.get('/evaluations', ctrl.getEvaluations);
router.post('/evaluations', authorize('super_admin', 'admin', 'hr', 'manager'), ctrl.createEvaluation);

module.exports = router;
