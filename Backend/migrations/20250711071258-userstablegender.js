"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const userstable = await queryInterface.describeTable("users");
    if (!("gender" in userstable)) {
      await queryInterface.addColumn("users", "gender", {
        type: Sequelize.STRING,
        allowNull: true,
      });
    }
  },

  async down(queryInterface, Sequelize) {
    const userstable = await queryInterface.describeTable("users");
    if ("gender" in userstable) {
      await queryInterface.removeColumn("users", "gender");
    }
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
  },
};
