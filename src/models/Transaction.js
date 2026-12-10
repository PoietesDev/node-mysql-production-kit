const { DataTypes } = require('sequelize');

module.exports = (sequelize) =>
  sequelize.define(
    'Transaction',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      referenceCode: {
        type: DataTypes.STRING(64),
        allowNull: false,
        unique: true
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: true
      },
      amount: {
        type: DataTypes.DECIMAL(14, 2),
        allowNull: false
      },
      currency: {
        type: DataTypes.STRING(10),
        defaultValue: 'IDR',
        allowNull: false
      },
      status: {
        type: DataTypes.ENUM('PENDING', 'PAID', 'FAILED'),
        defaultValue: 'PENDING',
        allowNull: false
      },
      source: {
        type: DataTypes.STRING(50),
        defaultValue: 'api',
        allowNull: false
      }
    },
    { tableName: 'transactions' }
  );