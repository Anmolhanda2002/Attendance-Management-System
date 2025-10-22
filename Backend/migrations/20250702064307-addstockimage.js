"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const stocktable = await queryInterface.describeTable("stock_inventory");
    if (!("image" in stocktable)) {
      await queryInterface.addColumn("stock_inventory", "image", {
        type: Sequelize.TEXT,
        allowNull: true,
      });
    }
  },

  async down(queryInterface, Sequelize) {
    const stocktable = await queryInterface.describeTable("stock_inventory");

    if ("image" in stocktable) {
      await queryInterface.removeColumn("stock_inventory", "image");
    }
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
  },
};
