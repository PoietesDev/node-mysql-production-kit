const fs = require('fs');
const path = require('path');
const sequelize = require('../config/database');

const db = { sequelize };

fs.readdirSync(__dirname)
  .filter((file) => file !== 'index.js' && file.endsWith('.js'))
  .forEach((file) => {
    const model = require(path.join(__dirname, file))(sequelize);
    db[model.name] = model;
  });

db.User.hasMany(db.RefreshToken, { foreignKey: 'userId', onDelete: 'CASCADE' });
db.RefreshToken.belongsTo(db.User, { foreignKey: 'userId' });

db.User.hasMany(db.Transaction, { foreignKey: 'userId', onDelete: 'SET NULL' });
db.Transaction.belongsTo(db.User, { foreignKey: 'userId' });

module.exports = db;