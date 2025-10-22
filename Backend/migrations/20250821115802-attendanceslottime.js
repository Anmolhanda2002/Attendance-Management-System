'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // ✅ Add slot_time column (JSON)
    const userstable = await queryInterface.describeTable("attendances");
    if (!("slot_time" in userstable)) {
      await queryInterface.addColumn("attendances", "slot_time", {
        type: Sequelize.JSON,
        allowNull: true,
      });
    }

    // ✅ Add last_action column (String)
    const attendancestable = await queryInterface.describeTable("attendances");
    if (!("last_action" in attendancestable)) {
      await queryInterface.addColumn("attendances", "last_action", {
        type: Sequelize.STRING,
        allowNull: true,
        defaultValue: null, // Default value can be adjusted
      });
    }
  },

  async down(queryInterface, Sequelize) {
    // ✅ Remove slot_time column if rolled back
    const userstable = await queryInterface.describeTable("attendances");
    if ("slot_time" in userstable) {
      await queryInterface.removeColumn("attendances", "slot_time");
    }

    const attendancestable = await queryInterface.describeTable("attendances");
    if ("last_action" in attendancestable) {
      await queryInterface.removeColumn("attendances", "last_action");
    }
  }
};
