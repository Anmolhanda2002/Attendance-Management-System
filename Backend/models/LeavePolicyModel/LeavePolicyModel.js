module.exports = (sequelize, DataTypes) => {
  const Employeeleavepolicy = sequelize.define(
    "employeeleavepolicy",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      userid: {
        type: DataTypes.INTEGER,
        references: {
          model: "users",
          key: "id",
        },
      },
      plannedleave: {
        type: DataTypes.DECIMAL(10, 2), // DECIMAL for fractional leave
        allowNull: false,
        defaultValue: "0.00",
      },
      casualleave: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: "0.00",
      },
      medicalleave: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: "0.00",
      },
      shortleave: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: "0.00",
      },
    },
    {
      tableName: "employeeleavepolicy",
      timestamps: true,
    }
  );

  Employeeleavepolicy.associate = (models) => {
    Employeeleavepolicy.belongsTo(models.users, {
      foreignKey: "userid",
      as: "userDetails",
    });
  };

  return Employeeleavepolicy;
};
