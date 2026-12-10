require('dotenv').config();

module.exports = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    name: process.env.DB_NAME || 'node_mysql_prod_db',
    user: process.env.DB_USER || 'root',
    pass: process.env.DB_PASS || ''
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'dev_access_secret',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresDays: Number(process.env.JWT_REFRESH_EXPIRES_DAYS) || 7
  },
  webhook: {
    apiKey: process.env.WEBHOOK_API_KEY || 'pk_live_demo_client_key',
    hmacSecret: process.env.WEBHOOK_HMAC_SECRET || 'whsec_super_secret_hmac_signing_key',
    toleranceSec: Number(process.env.WEBHOOK_TOLERANCE_SEC) || 300
  }
};