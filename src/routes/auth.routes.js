const express = require('express');
const authController = require('../controllers/auth.controller');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');

const router = express.Router();

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);
router.get('/me', requireAuth, authController.me);
router.get('/admin-check', requireAuth, requireRole('admin'), (req, res) => {
  res.status(200).json({ success: true, message: 'Admin access verified.', user: req.user });
});

module.exports = router;