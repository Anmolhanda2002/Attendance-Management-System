"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const leavetable = await queryInterface.describeTable("leave");
    if (!("policytype" in leavetable)) {
      await queryInterface.addColumn("leave", "policytype", {
        type: Sequelize.STRING,
        allowNull: true,
      });
    }
    /**
     * Add altering commands here.
     *
     * Example:
     * await queryInterface.createTable('users', { id: Sequelize.INTEGER });
     */
  },

  async down(queryInterface, Sequelize) {
    if ("policytype" in leavetable) {
      await queryInterface.removeColumn("leave", "policytype");
    }

  },
};
