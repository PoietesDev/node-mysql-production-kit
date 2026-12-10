const env = require('../config/env');
const { computeHmacSignature, safeCompare } = require('../utils/crypto');

const verifyHmacWebhook = (req, res, next) => {
  const apiKey = req.headers['x-api-key'];
  const timestamp = req.headers['x-timestamp'];
  const signature = req.headers['x-signature'];

  if (!apiKey || !timestamp || !signature) {
    return res.status(401).json({
      success: false,
      message: 'Missing X-Api-Key, X-Timestamp, or X-Signature headers.'
    });
  }

  if (!safeCompare(apiKey, env.webhook.apiKey)) {
    return res.status(401).json({ success: false, message: 'Invalid API key.' });
  }

  const tsNum = Number(timestamp);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > env.webhook.toleranceSec) {
    return res.status(401).json({
      success: false,
      message: 'Webhook timestamp expired or invalid (replay protection).'
    });
  }

  const rawBody = req.rawBody || JSON.stringify(req.body || {});
  const expectedSig = computeHmacSignature(env.webhook.hmacSecret, timestamp, rawBody);

  if (!safeCompare(signature, expectedSig)) {
    return res.status(401).json({ success: false, message: 'Invalid HMAC signature.' });
  }

  return next();
};

module.exports = verifyHmacWebhook;