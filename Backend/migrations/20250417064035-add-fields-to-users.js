module.exports = {
  up: async (queryInterface, Sequelize) => {
    try {
      await queryInterface.addColumn("users", "date_of_joining", {
        type: Sequelize.DATEONLY,
        allowNull: true,
      });
    } catch (err) {
      console.warn("date_of_joining already exists");
    }

    try {
      await queryInterface.addColumn("users", "date_of_birth", {
        type: Sequelize.DATEONLY,
        allowNull: true,
      });
    } catch (err) {
      console.warn("date_of_birth already exists");
    }

    try {
      await queryInterface.addColumn("users", "contact_no", {
        type: Sequelize.STRING,
        allowNull: true,
      });
    } catch (err) {
      console.warn("contact_no already exists");
    }

    try {
      await queryInterface.addColumn("users", "personal_email", {
        type: Sequelize.STRING,
        allowNull: true,
      });
    } catch (err) {
      console.warn("personal_email already exists");
    }

    try {
      await queryInterface.addColumn("users", "middle_name", {
        type: Sequelize.STRING,
        allowNull: true,
      });
    } catch (err) {
      console.warn("middle_name already exists");
    }
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn("users", "date_of_joining");
    await queryInterface.removeColumn("users", "date_of_birth");
    await queryInterface.removeColumn("users", "contact_no");
    await queryInterface.removeColumn("users", "personal_email");
    await queryInterface.removeColumn("users", "middle_name");
    await queryInterface.removeColumn("attendances", "leaveid").catch(() => {});
  },
};
