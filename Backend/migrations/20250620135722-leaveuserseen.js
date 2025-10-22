"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const leavetable = await queryInterface.describeTable("leave");
    if (!("seenuser" in leavetable)) {
      await queryInterface.addColumn("leave", "seenuser", {
        type: Sequelize.INTEGER,
        allowNull: true,
        default: 0,
      });
    }
  },

  async down(queryInterface, Sequelize) {
    const leavetable = await queryInterface.describeTable("leave");

    if ("seenuser" in leavetable) {
      await queryInterface.removeColumn("leave", "userseen");
    }
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
  },
};
