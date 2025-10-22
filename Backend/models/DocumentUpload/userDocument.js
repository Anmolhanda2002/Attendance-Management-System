module.exports = (sequelize, DataTypes) => {
  const UserDocument = sequelize.define(
    "userdocument", // MUST match actual table name in DB
    {
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      documentId: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      tableName: "userdocument", 
      timestamps: true,
    }
  );

  return UserDocument;
};
