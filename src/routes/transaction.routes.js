const express = require('express');
const txController = require('../controllers/transaction.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const enforceIdempotency = require('../middlewares/idempotency.middleware');

const router = express.Router();

router.get('/', requireAuth, txController.listTransactions);
router.post('/', requireAuth, enforceIdempotency, txController.createTransaction);

module.exports = router;