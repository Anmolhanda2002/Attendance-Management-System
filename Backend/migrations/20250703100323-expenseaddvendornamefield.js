'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
   const expensetable = await queryInterface.describeTable("expenses");
    if (!("vendor_name" in expensetable)) {
      await queryInterface.addColumn("expenses", "vendor_name", {
        type: Sequelize.TEXT,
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

  async down (queryInterface, Sequelize) {
        const expensetable = await queryInterface.describeTable("expenses");

    if ("vendor_name" in expensetable) {
      await queryInterface.removeColumn("expenses", "vendor_name");
    }
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
  }
};
