const express = require('express');
const router = express.Router();
const ctrl = require('./crm.controller');
const { protect, authorize } = require('../../middleware/auth.middleware');

router.use(protect);

const salesRoles = ['super_admin', 'admin', 'sales_manager', 'sales_rep'];

router.get('/customers', authorize(...salesRoles), ctrl.getCustomers);
router.post('/customers', authorize(...salesRoles), ctrl.createCustomer);

router.get('/leads', authorize(...salesRoles), ctrl.getLeads);
router.post('/leads', authorize(...salesRoles), ctrl.createLead);
router.patch('/leads/:id/status', authorize(...salesRoles), ctrl.updateLeadStatus);

module.exports = router;
