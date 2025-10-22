const db = require("../Connection");
const { Op } = require("sequelize");

const syncShortLeaveToCasual = async () => {
  try {
    // console.log("🔄 Starting shortleave-to-casualleave sync...");

    const employees = await db.Employeeleavepolicy.findAll({
      where: {
        shortleave: {
          [Op.gte]: 4, // Only where shortleave >= 4
        },
      },
    });

    // console.log(`✅ Found ${employees.length} employee(s) with >= 4 shortleave.`);

    for (const emp of employees) {
      const currentShortLeave = emp.shortleave;
      const currentCasualLeave = emp.casualleave;

      // Subtract 4 shortleave, add 1 casualleave
      const newShortLeave = currentShortLeave - 4;
      const newCasualLeave = currentCasualLeave + 1;

      await db.Employeeleavepolicy.update(
        {
          shortleave: newShortLeave,
          casualleave: newCasualLeave,
        },
        {
          where: { id: emp.id },
        }
      );

    //   console.log(
    //     `👤 UserID ${emp.user_id}: shortleave ${currentShortLeave} → ${newShortLeave}, casualleave ${currentCasualLeave} → ${newCasualLeave}`
    //   );
    }

    // console.log("✅ Shortleave-to-casualleave sync completed!");
  } catch (error) {
    console.error("❌ Error syncing shortleave to casualleave:", error);
  }
};

module.exports = syncShortLeaveToCasual;
