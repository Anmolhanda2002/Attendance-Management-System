const db = require("../Connection");
const moment = require("moment");

const checkEmployeePolicyleaveTable = async () => {
  try {
    const today = moment().startOf("day");
    const janReset = today.month() === 0 && today.date() === 1;
    const julyReset = today.month() === 6 && today.date() === 1;

    if (janReset || julyReset) {
      await db.Employeeleavepolicy.destroy({ where: {} });
      console.log("Employee leave policy reset successfully.");
    } else {
      console.log("No reset needed today.");
    }
  } catch (error) {
    console.error("Error during leave policy reset:", error);
  }
};

module.exports = checkEmployeePolicyleaveTable;
