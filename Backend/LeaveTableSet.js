const db = require("./Connection.js");
const moment = require("moment");
const { Op } = require("sequelize");

const checkLeaveTable = async () => {
  try {
    const today = moment().startOf("day").format("YYYY-MM-DD");

    const leaves = await db.applyleave.findAll({
      where: {
        status: "Approved",
        [Op.or]: [
          { start_date: { [Op.eq]: today } },
          { end_date: { [Op.eq]: today } },
          {
            [Op.and]: [
              { start_date: { [Op.lte]: today } },
              { end_date: { [Op.gte]: today } },
            ],
          },
        ],
      },
    });

    for (const leave of leaves) {
      const existingAttendance = await db.attendances.findOne({
        where: {
          user_id: leave.user_id,
          date: today,
        },
      });

      if (!existingAttendance) {
        let status = "Leave";

        // console.log(leave.type);
        // Adjust status based on leave type
        if (leave.type == "Halfday") {
          status = "Halfday";
        } else if (leave.type === "ShortLeave") {
          status = "ShortLeave";
        }

        const attenace = await db.attendances.create({
          user_id: leave.user_id,
          date: today,
          status,
          leavetype: leave.policytype,
          leaveid: leave.id,
          comment: leave.type, // optional: store the original type
        });

        // console.log(attenace)
        // Optional log
        // console.log(`Attendance created for user_id ${leave.user_id} as ${status} on ${today}`);
      } else {
        // Optional log
        // console.log(`Attendance already exists for user_id ${leave.user_id} on ${today}`);
      }
    }
  } catch (error) {
    console.error("Error checking leave table:", error);
  }
};

module.exports = checkLeaveTable;
