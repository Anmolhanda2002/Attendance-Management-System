module.exports = (Sequelize, DataTypes) => {
  const dailytask = Sequelize.define(
    "leave",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: {
        type: DataTypes.INTEGER,
        references: {
          model: "users",
          key: "id",
        },
      },
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false
      },
      task_title: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      task_type: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      start_time: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      time_in: {
        type: DataTypes.STRING,
        allowNull: false,
      },

      status: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      priority: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      department_id: {
        type: DataTypes.INTEGER,
        references: {
          model: 'departments',
          key: 'id',
        },
        require: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      project: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      attachments: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      tableName: "daily_tasks",
      timestamps: true,
    }
  );

  dailytask.associate = (models) => {
    dailytask.belongsTo(models.users, {
      foreignKey: "user_id",
      as: "userDetails",
    });
    dailytask.belongsTo(models.departments, { foreignKey: 'department_id' });
  };

  return dailytask;
};
