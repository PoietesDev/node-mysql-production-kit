const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define(
    'IdempotencyRecord',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      idempotencyKey: {
        type: DataTypes.STRING(128),
        allowNull: false,
        unique: true
      },
      requestHash: {
        type: DataTypes.STRING(64),
        allowNull: false
      },
      responseStatus: {
        type: DataTypes.INTEGER,
        allowNull: false
      },
      responseBody: {
        type: DataTypes.JSON,
        allowNull: false
      }
    },
    { tableName: 'idempotency_records' }
  );