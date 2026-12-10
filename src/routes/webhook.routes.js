const express = require('express');
const txController = require('../controllers/transaction.controller');
const verifyHmacWebhook = require('../middlewares/hmacAuth.middleware');
const enforceIdempotency = require('../middlewares/idempotency.middleware');

const router = express.Router();

router.post('/payment-callback', verifyHmacWebhook, enforceIdempotency, txController.handlePaymentWebhook);

module.exports = router;