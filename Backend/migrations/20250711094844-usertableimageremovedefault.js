"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.changeColumn("users", "image", {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: null, // This removes any default value
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn("users", "image", {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: "uploads/default.jpeg", // Revert to previous default if needed
    });
  },
};
