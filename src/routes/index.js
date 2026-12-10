const express = require('express');
const healthRoutes = require('./health.routes');
const authRoutes = require('./auth.routes');
const transactionRoutes = require('./transaction.routes');
const webhookRoutes = require('./webhook.routes');

const router = express.Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/transactions', transactionRoutes);
router.use('/webhooks', webhookRoutes);

module.exports = router;