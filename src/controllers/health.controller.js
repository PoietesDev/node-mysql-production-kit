const db = require('../models');

const getHealth = async (req, res, next) => {
  try {
    await db.sequelize.authenticate();
    res.status(200).json({
      success: true,
      status: 'healthy',
      database: 'connected',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    next(err);
  }
};

module.exports = { getHealth };