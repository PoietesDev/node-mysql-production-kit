const db = require('../models');
const { sha256 } = require('../utils/crypto');

const enforceIdempotency = async (req, res, next) => {
  const key = req.headers['idempotency-key'];
  if (!key || typeof key !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Idempotency-Key header is required for this endpoint.'
    });
  }

  const requestHash = sha256(`${req.method}:${req.originalUrl}:${JSON.stringify(req.body || {})}`);

  try {
    const existing = await db.IdempotencyRecord.findOne({ where: { idempotencyKey: key } });
    if (existing) {
      if (existing.requestHash !== requestHash) {
        return res.status(409).json({
          success: false,
          message: 'Idempotency-Key already used with a different request payload.'
        });
      }
      res.set('X-Idempotent-Replay', 'true');
      return res.status(existing.responseStatus).json(existing.responseBody);
    }

    const originalJson = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        db.IdempotencyRecord.create({
          idempotencyKey: key,
          requestHash,
          responseStatus: res.statusCode,
          responseBody: body
        }).catch(() => {});
      }
      return originalJson(body);
    };

    return next();
  } catch (err) {
    return next(err);
  }
};

module.exports = enforceIdempotency;