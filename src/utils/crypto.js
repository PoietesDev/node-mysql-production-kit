const crypto = require('crypto');

const sha256 = (value) =>
  crypto.createHash('sha256').update(String(value)).digest('hex');

const computeHmacSignature = (secret, timestamp, rawBody) => {
  const payload = `${timestamp}.${rawBody}`;
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
};

const safeCompare = (a, b) => {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

module.exports = {
  sha256,
  computeHmacSignature,
  safeCompare
};