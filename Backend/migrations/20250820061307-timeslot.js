"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const userstable = await queryInterface.describeTable("users");
    if (!("userslot" in userstable)) {
      await queryInterface.addColumn("users", "userslot", {
        type: Sequelize.BOOLEAN,
        allowNull: true,
        default: false,
      });
    }
  },

  async down(queryInterface, Sequelize) {
    const userstable = await queryInterface.describeTable("users");
    if ("userslot" in userstable) {
      await queryInterface.removeColumn("users", "userslot");
    }
  },
};
