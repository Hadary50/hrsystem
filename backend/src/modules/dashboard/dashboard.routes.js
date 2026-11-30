const express = require('express');
const router = express.Router();
const ctrl = require('./dashboard.controller');
const { protect } = require('../../middleware/auth.middleware');

router.use(protect);
router.get('/summary', ctrl.getSummary);
router.get('/kpis', ctrl.getKPIs);

module.exports = router;
