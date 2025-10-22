module.exports = (sequelize, DataTypes) => {
  const Expense = sequelize.define(
    "expenses",
    {
      expense_id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      expense_type_id: {
        type: DataTypes.INTEGER,
        references: {
          model: "expense_types",
          key: "id",
        },
        require: true,
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      payment_method: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      department_id: {
        type: DataTypes.INTEGER,
        references: {
          model: "departments",
          key: "id",
        },
        require: true,
      },
      status: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      attachments: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      vendor_name: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: "expenses",
      timestamps: true,
    }
  );

  Expense.associate = (models) => {
    Expense.belongsTo(models.departments, { foreignKey: "department_id" });
    Expense.belongsTo(models.ExpenseType, { foreignKey: "expense_type_id" });
  };

  return Expense;
};
