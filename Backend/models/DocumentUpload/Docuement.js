module.exports = (sequelize, DataTypes) => {
  const Document = sequelize.define(
    "document",
    {
      id: {
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      filePath: {
        type: DataTypes.STRING,
        allowNull: false,
      },
    },
    {
      tableName: "documents",
      timestamps: true,
    }
  );

  Document.associate = (models) => {
    Document.belongsToMany(models.users, {
      through: "userdocument",
      foreignKey: "documentId",
      otherKey: "userId",
      as: "users",
    });
  };
  return Document;
};
