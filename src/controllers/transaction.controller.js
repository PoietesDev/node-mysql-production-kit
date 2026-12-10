const db = require('../models');

const listTransactions = async (req, res, next) => {
  try {
    const where = req.user.role === 'admin' ? {} : { userId: req.user.sub };
    const rows = await db.Transaction.findAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: 50
    });
    return res.status(200).json({ success: true, data: rows });
  } catch (err) {
    return next(err);
  }
};

const createTransaction = async (req, res, next) => {
  try {
    const { referenceCode, amount, currency } = req.body;
    if (!referenceCode || Number(amount) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'referenceCode and positive amount are required.'
      });
    }

    const tx = await db.Transaction.create({
      referenceCode: String(referenceCode).trim(),
      userId: req.user.sub,
      amount: Number(amount),
      currency: currency || 'IDR',
      status: 'PENDING',
      source: 'user-api'
    });

    return res.status(201).json({ success: true, data: tx });
  } catch (err) {
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ success: false, message: 'Duplicate referenceCode.' });
    }
    return next(err);
  }
};

const handlePaymentWebhook = async (req, res, next) => {
  try {
    const { referenceCode, status } = req.body;
    if (!referenceCode || !['PAID', 'FAILED'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'referenceCode and valid status (PAID or FAILED) are required.'
      });
    }

    const tx = await db.Transaction.findOne({ where: { referenceCode } });
    if (!tx) {
      return res.status(404).json({ success: false, message: 'Transaction not found.' });
    }

    await tx.update({ status, source: 'hmac-webhook' });
    return res.status(200).json({ success: true, data: tx });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  listTransactions,
  createTransaction,
  handlePaymentWebhook
};