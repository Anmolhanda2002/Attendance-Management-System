'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const tableName = 'employeeleavepolicy';
    const tableDesc = await queryInterface.describeTable(tableName);

    if (!tableDesc.plannedleave) {
      await queryInterface.addColumn(tableName, 'plannedleave', {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      });
    }

    if (!tableDesc.casualleave) {
      await queryInterface.addColumn(tableName, 'casualleave', {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      });
    }

    if (!tableDesc.medicalleave) {
      await queryInterface.addColumn(tableName, 'medicalleave', {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      });
    }
  },

  async down(queryInterface) {
    const tableName = 'employeeleavepolicy';
    await queryInterface.removeColumn(tableName, 'plannedleave');
    await queryInterface.removeColumn(tableName, 'casualleave');
    await queryInterface.removeColumn(tableName, 'medicalleave');
  },
};
