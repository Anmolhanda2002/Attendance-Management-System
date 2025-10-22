const db = require("../Connection");
const { Op } = require("sequelize");

const RemaningAbsent = async () => {
  try {
    const today = new Date();
    const dateString = today.toISOString().split("T")[0];
    const dayOfWeek = today.getDay();

    // ✅ Skip Saturday and Sunday
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      console.log(`Today is ${dayOfWeek === 0 ? "Sunday" : "Saturday"}, skipping absent marking.`);
      return;
    }

    // ✅ Get all active users
    const allUsers = await db.users.findAll({
      where: { status: "1" },
      attributes: ["id"],
    });
    const userIds = allUsers.map((user) => user.id);

    // ✅ Get users who marked attendance today
    const attendedUsers = await db.attendances.findAll({
      where: {
        date: dateString,
        user_id: { [Op.in]: userIds },
      },
      attributes: ["user_id"],
    });
    const attendedUserIds = attendedUsers.map((record) => record.user_id);

    // ✅ Identify absent users
    const absentUserIds = userIds.filter((id) => !attendedUserIds.includes(id));

    // ✅ Prepare absent records
    const absentRecords = absentUserIds.map((userId) => ({
      user_id: userId,
      date: dateString,
      status: "Absent",
      in_time: null,
      out_time: null,
    }));

    // ✅ Insert absent records
    if (absentRecords.length > 0) {
      await db.attendances.bulkCreate(absentRecords);
      console.log(`${absentRecords.length} users marked as Absent.`);
    }

    // ✅ Fix wrongly marked ShortLeave/Halfday with no time
    const wrongMarkedRecords = await db.attendances.findAll({
      where: {
        date: dateString,
        status: { [Op.in]: ["ShortLeave", "Halfday"] },
        in_time: null,
        out_time: null,
      },
    });

    for (const record of wrongMarkedRecords) {
      record.status = "Absent";
      await record.save();
    }

    if (wrongMarkedRecords.length > 0) {
      console.log(`${wrongMarkedRecords.length} wrongly marked ShortLeave/Halfday updated to Absent.`);
    } else {
      console.log("No invalid ShortLeave or Halfday records found.");
    }

    // ✅ Update 'leavetype' to null for all Present users
    const presentRecords = await db.attendances.findAll({
      where: {
        date: dateString,
        status: "Present",
        user_id: { [Op.in]: userIds },
      },
    });

    for (const record of presentRecords) {
      if (record.leavetype !== null) {
        record.leavetype = null;
        await record.save();
      }
    }

    if (presentRecords.length > 0) {
      console.log(`${presentRecords.length} Present users' leavetype set to null.`);
    }

  } catch (error) {
    console.error("Error in RemaningAbsent script:", error);
  }
};

module.exports = RemaningAbsent;
