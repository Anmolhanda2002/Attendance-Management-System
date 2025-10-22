"use strict";

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.sequelize.query(`
      ALTER TABLE attendances 
      MODIFY COLUMN status ENUM('Present', 'Absent', 'Halfday', 'Pending', 'Leave', 'ShortLeave');
    `);
  },

  down: async (queryInterface, Sequelize) => {
    // Optional: remove 'ShortLeave' if you want to rollback (but you can't really remove ENUMs directly)
    await queryInterface.sequelize.query(`
      ALTER TABLE attendances 
      MODIFY COLUMN status ENUM('Present', 'Absent', 'Halfday', 'Pending', 'Leave');
    `);
  },
};
