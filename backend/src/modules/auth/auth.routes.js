const express = require('express');
const router = express.Router();
const authController = require('./auth.controller');
const { protect, authorize } = require('../../middleware/auth.middleware');
const { validate, registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema, changePasswordSchema } = require('./auth.validation');

// Public routes
router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/refresh-token', authController.refreshToken);
router.post('/forgot-password', validate(forgotPasswordSchema), authController.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), authController.resetPassword);

// Protected routes
router.use(protect);
router.post('/logout', authController.logout);
router.get('/profile', authController.getProfile);
router.patch('/profile', authController.updateProfile);
router.patch('/change-password', validate(changePasswordSchema), authController.changePassword);

// Admin only
router.get('/users', authorize('super_admin', 'admin'), authController.getAllUsers);
router.patch('/users/:id/role', authorize('super_admin', 'admin'), authController.updateUserRole);
router.patch('/users/:id/toggle-status', authorize('super_admin', 'admin'), authController.toggleUserStatus);

module.exports = router;
