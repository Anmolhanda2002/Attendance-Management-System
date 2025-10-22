module.exports = (sequelize, DataTypes) => {
  const AuthorithedEmployee = sequelize.define(
    "authorithedemployee",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
      },
      activation_code: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      tableName: "authorithedemployee",
      timestamps: true,
    }
  );

  AuthorithedEmployee.associate = (models) => {
    AuthorithedEmployee.belongsTo(models.users, {
      foreignKey: "userId",
      as: "userDetails",
    });
  };

  return AuthorithedEmployee;
};
