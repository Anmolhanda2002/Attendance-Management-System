module.exports = (sequelize, DataTypes) => {
  const Attendance = sequelize.define(
    "attendances",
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
      in_time: DataTypes.TIME,
      out_time: DataTypes.TIME,
      date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      comment: DataTypes.TEXT,
      status: {
        type: DataTypes.ENUM(
          "Present",
          "Absent",
          "Halfday",
          "Pending",
          "Leave",
          "ShortLeave"
        ),
      },
      leaveid: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      useragent: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      leavetype: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      slot_time: {
        type: DataTypes.JSON,
        allowNull: true,
      },
      last_action:{
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null,
      }
    },
    {
      tableName: "attendances",
      timestamps: false,
    }
  );

  Attendance.associate = (models) => {
    Attendance.belongsTo(models.users, {
      foreignKey: "user_id",
      as: "userDetails",
    });
  };

  return Attendance;
};
