"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const attendanceTable = await queryInterface.describeTable("attendances");
    const inventoryTable = await queryInterface.describeTable("inventory");
    if (!attendanceTable.leaveid) {
      await queryInterface.addColumn("attendances", "leaveid", {
        type: Sequelize.STRING,
        allowNull: true,
      });
    }

    if (
      inventoryTable.description &&
      inventoryTable.description.type !== "TEXT"
    ) {
      await queryInterface.changeColumn("inventory", "description", {
        type: Sequelize.TEXT,
        allowNull: true, // set according to your requirement
      });
    }
  },

  async down(queryInterface, Sequelize) {
    const attendanceTable = await queryInterface.describeTable("attendances");
    const inventoryTable = await queryInterface.describeTable("inventory");
    if (attendanceTable.leaveid) {
      await queryInterface.removeColumn("attendances", "leaveid");
    }
    if (
      inventoryTable.description &&
      inventoryTable.description.type !== "VARCHAR(255)"
    ) {
      await queryInterface.changeColumn("inventory", "description", {
        type: Sequelize.STRING,
        allowNull: true,
      });
    }
  },
};
