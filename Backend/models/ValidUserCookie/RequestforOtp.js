module.exports = (sequelize, DataTypes) => {
  const requestAuthenticateDevice = sequelize.define(
    "requestnotifyauthenticatedevice",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      request_user_id: {},
      user_agent: {},
      date_request:{},
      view_user:{},
      view_admin:{},
      otp:{},
      handle_by:{},
      request_status:{},


    }
  );
};
