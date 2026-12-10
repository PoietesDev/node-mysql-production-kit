const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Transaction = sequelize.define(
    'Transaction',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true
      },
      userId: {
        type: DataTypes.UUID,
        allowNull: false
      },
      title: {
        type: DataTypes.STRING(150),
        allowNull: false
      },
      category: {
        type: DataTypes.STRING(60),
        allowNull: false,
        defaultValue: 'Operasional'
      },
      amount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false
      },
      notes: {
        type: DataTypes.STRING(255),
        allowNull: true
      }
    },
    { tableName: 'transactions' }
  );

  Transaction.associate = (models) => {
    Transaction.belongsTo(models.User, {
      foreignKey: 'userId',
      as: 'user'
    });
  };

  return Transaction;
};