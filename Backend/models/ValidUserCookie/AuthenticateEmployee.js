module.exports = (Sequelize, DataTypes) => {
  const AuthenticateUser = Sequelize.define(
    "authencatemployee",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
      },
      trusted_token: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      Otp: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      Otp_expire: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },

    {
      tableName: "authencatemployee",
      timestamps: true,
    }
  );

  AuthenticateUser.associate = (models) => {
    AuthenticateUser.belongsTo(models.users, {
      foreignKey: "user_id",
      as: "userDetails",
    });
  };

  return AuthenticateUser;
};
