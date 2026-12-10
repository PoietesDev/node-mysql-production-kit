const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const createRateLimiter = require('./middlewares/rateLimiter');
const errorHandler = require('./middlewares/errorHandler');
const apiRoutes = require('./routes');

const app = express();

app.use(helmet());
app.use(cors());
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf.toString('utf8');
    }
  })
);
app.use(createRateLimiter({ windowMs: 60_000, maxRequests: 100 }));

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'node-mysql-production-kit',
    version: '1.0.0',
    endpoints: {
      health: '/api/v1/health',
      auth: '/api/v1/auth',
      transactions: '/api/v1/transactions',
      webhooks: '/api/v1/webhooks/payment-callback'
    }
  });
});

app.use('/api/v1', apiRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found.' });
});

app.use(errorHandler);

module.exports = app;