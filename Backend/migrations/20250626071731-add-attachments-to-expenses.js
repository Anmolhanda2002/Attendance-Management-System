'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    /**
     * Add altering commands here.
     *
     * Example:
     * await queryInterface.createTable('users', { id: Sequelize.INTEGER });
     */
    try {
      await queryInterface.addColumn("expenses", "attachments", {
        type: Sequelize.STRING,
        allowNull: true,
        after: "notes",
      });
    } catch (err) {
      console.warn("attachments column already exists in expenses table");
    }
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.removeColumn("expenses", "attachments").catch(() => {});
  }
};
