module.exports = (sequelize, DataTypes) => {
  const settingtable = sequelize.define(
    "settings",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      setting_name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      dependent_table: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      value: {
        type: DataTypes.STRING,
        allowNull: false,
      },
    },
    {
      tablename: "settings",
      timestamps: true,
    }
  );
  return settingtable;
};
