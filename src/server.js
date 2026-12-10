const env = require('./config/env');
const app = require('./app');
const db = require('./models');

const startServer = async () => {
  try {
    await db.sequelize.authenticate();
    await db.sequelize.sync();
    console.log('[DB] Connected & models synchronized.');

    const server = app.listen(env.port, () => {
      console.log(`[SERVER] Running at http://localhost:${env.port}`);
    });

    const shutdown = async (signal) => {
      console.log(`[SERVER] ${signal} received. Closing gracefully...`);
      server.close(async () => {
        await db.sequelize.close();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[DB] Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();