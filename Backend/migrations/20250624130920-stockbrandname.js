"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const stocktable = await queryInterface.describeTable("stock_inventory");
    if (!("brand_name" in stocktable)) {
      await queryInterface.addColumn("stock_inventory", "brand_name", {
        type: Sequelize.STRING,
        allowNull: true,
      });
    }
  },

  async down(queryInterface, Sequelize) {
    const stocktable = await queryInterface.describeTable("stock_inventory");

    if ("brand_name" in stocktable) {
      await queryInterface.removeColumn("stock_inventory", "brand_name");
    }
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
  },
};
