"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const userstable = await queryInterface.describeTable("attendances");
    if (!("leavetype" in userstable)) {
      await queryInterface.addColumn("attendances", "leavetype", {
        type: Sequelize.STRING,
        allowNull: true,
      });
    }
  },

  async down(queryInterface, Sequelize) {
    const userstable = await queryInterface.describeTable("attendances");
    if ("leavetype" in userstable) {
      await queryInterface.removeColumn("attendances", "leavetype");
    }
  },
};
