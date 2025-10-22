"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const expensetable = await queryInterface.describeTable(
      "employeeleavepolicy"
    );
    if (!("shortleave" in expensetable)) {
      await queryInterface.addColumn("employeeleavepolicy", "shortleave", {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: "0",
      });
    }
  },

  async down(queryInterface, Sequelize) {
    const leavetable = await queryInterface.describeTable("employeeleavepolicy");
    if ("shortleave" in leavetable) {
      await queryInterface.removeColumn("employeeleavepolicy", "shortleave");
    }
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
  },
};
