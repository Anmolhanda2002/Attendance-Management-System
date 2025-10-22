const db = require("../Connection");
const { Op } = require("sequelize");
const moment = require("moment");

const syncApprovedLeavesToAttendance = async () => {
  try {
    const today = moment().startOf("day").format("YYYY-MM-DD");

    const approvedLeaves = await db.applyleave.findAll({
      where: {
        status: "Approved",
        [Op.or]: [
          { start_date: today },
          { end_date: today },
          {
            [Op.and]: [
              { start_date: { [Op.lte]: today } },
              { end_date: { [Op.gte]: today } },
            ],
          },
        ],
      },
    });

    for (const leave of approvedLeaves) {
      const { user_id, id: leaveId, type, start_date, end_date } = leave;

      if (type === "Halfday" || type === "ShortLeave") {
        //console.log(`Skipping ${type} leave for user_id ${user_id}`);
        continue;
      }

      const start = moment(start_date).format("YYYY-MM-DD");
      const end = end_date
        ? moment(end_date).format("YYYY-MM-DD")
        : start; // if end_date null, treat as same day

      // Get all dates between start and end (inclusive)
      const leaveDates = [];
      let current = moment(start);
      const last = moment(end);
      while (current.isSameOrBefore(last)) {
        leaveDates.push(current.format("YYYY-MM-DD"));
        current.add(1, "day");
      }

      for (const date of leaveDates) {
        // Check if attendance exists
        const existingAttendance = await db.attendances.findOne({
          where: {
            user_id,
            date,
          },
        });

        if (existingAttendance) {
          if (existingAttendance.status !== "Leave") {
            // Update only if not already "Leave"
            await existingAttendance.update({
              status: "Leave",
              leaveid: leaveId,
            });
           // console.log(`✅ Updated attendance to 'Leave' for user ${user_id} on ${date}`);
          } else {
            //console.log(`⏩ Already 'Leave' for user ${user_id} on ${date}`);
          }
        } else {
          // If attendance doesn't exist, create a new record
          await db.attendances.create({
            user_id,
            date,
            status: "Leave",
            leaveid: leaveId,
          });
          //console.log(`➕ Created leave attendance for user ${user_id} on ${date}`);
        }
      }
    }
  } catch (error) {
    console.error("❌ Error syncing leaves to attendance:", error);
  }
};

module.exports = syncApprovedLeavesToAttendance;
