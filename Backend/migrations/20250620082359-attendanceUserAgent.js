"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable("attendances");

    // Column name must be exactly as used in migration/model
    if (!("useragent" in table)) {
      await queryInterface.addColumn("attendances", "useragent", {
        type: Sequelize.STRING,
        allowNull: true,
      });
    }
  },

  async down(queryInterface, Sequelize) {
    const table = await queryInterface.describeTable("attendances");

    if ("useragent" in table) {
      await queryInterface.removeColumn("attendances", "useragent");
    }
  },
};
