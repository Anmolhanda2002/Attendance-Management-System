"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const users = await queryInterface.describeTable("users");
    if (!users.office_type) {
      await queryInterface.addColumn("users", "office_type", {
        type: Sequelize.ENUM("inOffice", "remoteWork"),
        allowNull: false,
        default: "inOffice",
      });
    }
  },

  
  async down(queryInterface, Sequelize) {
     const users = await queryInterface.describeTable("users");
     if(users.office_type){
       await queryInterface.removeColumn("users", "office_type");
     }
  },
};


