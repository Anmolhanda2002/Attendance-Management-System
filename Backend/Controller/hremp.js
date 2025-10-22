const { Sequelize, Op } = require("sequelize");
const db = require("../Connection");
const { Parser } = require("json2csv");
const moment = require("moment");
const NotificationService = require("../Firebase/Services/NotificationServices");

async function getFCMTokensForRoles(roles) {
  const users = await db.users.findAll({
    include: {
      model: db.roles,
      as: "roleDetails",
      attributes: ["role"],
      where: { role: roles },
    },
    attributes: ["id"],
  });

  const userIds = users.map((user) => user.id);

  const fcmTokens = await db.Notification.findAll({
    where: {
      userId: userIds,
      allow_notifcation: 1,
    },
    attributes: ["fcm_token"],
  });

  return fcmTokens
    .map((notification) => notification.fcm_token)
    .filter((token) => token);
}

async function findId(id, description) {
  try {
    // Find the user and include role details
    const user = await db.users.findOne({
      where: { id },
      include: {
        model: db.roles,
        as: "roleDetails",
        attributes: ["role"],
      },
    });

    // console.log("User found:", user ? user.toJSON() : "User not found");

    if (!user) {
      // console.log("User not found, exiting.");
      return;
    }

    const userRole = user.roleDetails.role;

    if (userRole === "Employee") {
      const fcmTokens = await getFCMTokensForRoles(["HR", "Admin"]);

      if (fcmTokens.length > 0) {
        await NotificationService.sendNotification(
          fcmTokens,
          user.email,
          description
        );
      } else {
      }
    } else if (userRole === "HR") {
      // console.log(
      //   "User role is HR, looking for Admin users with notifications enabled."
      // );

      const fcmTokens = await getFCMTokensForRoles(["Admin"]);

      if (fcmTokens.length > 0) {
        await NotificationService.sendNotification(
          fcmTokens,
          `${user.email}`,
          description
        );
      } else {
        // console.log("No Admin users with notifications enabled, skipping.");
      }
    } else {
      // console.log("User is not an Employee or HR, skipping notification.");
    }
  } catch (error) {
    console.error("Error in findId:", error);
  }
}

async function sendNotificationToUser(userId, title, description) {
  try {
    const fcmTokens = await db.Notification.findAll({
      where: {
        userId,
        allow_notifcation: 1,
      },
      attributes: ["fcm_token"],
    });

    const tokens = fcmTokens.map((n) => n.fcm_token).filter((t) => t);

    if (tokens.length > 0) {
      await NotificationService.sendNotification(tokens, title, description);
    } else {
      console.log("No notification tokens found for user:", userId);
    }
  } catch (err) {
    console.error("Error sending user notification:", err.message);
  }
}

const CheckAvailableLeave = async (req, res) => {
  const userId = req.params.id;

  try {
    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const today = moment();
    const currentYear = today.year();

    // Determine session range
    const isFirstSession = today.month() < 6; // Jan–June: months 0–5
    const sessionStart = isFirstSession
      ? `${currentYear}-01-01`
      : `${currentYear}-07-01`;
    const sessionEnd = isFirstSession
      ? `${currentYear}-06-30`
      : `${currentYear}-12-31`;

    // Fetch approved leaves in current session
    const leaves = await db.applyleave.findAll({
      where: {
        user_id: userId,
        status: "Approved",
        start_date: {
          [Op.between]: [sessionStart, sessionEnd],
        },
      },
    });

    // Count leaves per type and policy
    let casual = 0;
    let planned = 0;
    let medical = 0;

    for (const leave of leaves) {
      const type = leave.type?.toLowerCase();
      const policy = leave.policytype?.toLowerCase();

      const startDate = moment(leave.start_date);
      const endDate = moment(leave.end_date || leave.start_date);
      const leaveDays = endDate.diff(startDate, "days") + 1;

      let valueToAdd = 0;

      if (type === "fullday") {
        valueToAdd = leaveDays;
      } else if (type === "halfday" && policy === "casualleave") {
        valueToAdd = 0.5;
      } else if (type === "shortleave" && policy === "casualleave") {
        valueToAdd = 0.25;
      } else {
        continue;
      }

      if (policy === "casualleave") casual += valueToAdd;
      else if (policy === "plannedleave") planned += valueToAdd;
      else if (policy === "medicalleave") medical += valueToAdd;
    }

    const totalLeaves = casual + planned + medical;

    const isLimitReached = totalLeaves >= 6;

    return res.status(200).json({
      success: true,
      message: isLimitReached
        ? "User has completed 6 or more leaves."
        : "Leaves are available.",
      isLimitReached,
      totalLeaves,
      breakdown: {
        casual_leave: casual,
        planned_leave: planned,
        medical_leave: medical,
      },
      session: `${sessionStart} to ${sessionEnd}`,
    });
  } catch (error) {
    console.error("Error checking available leave:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

const applyleave = async (req, res) => {
  const {
    user_id,
    start_date,
    end_date,
    comment,
    type,
    shortInTime,
    shortOutTime,
    leaveTypepolicy,
  } = req.body;

  const today = new Date();
  const todayString = today.toISOString().split("T")[0];

  // ✅ Basic validations
  if (!start_date || !type) {
    return res
      .status(400)
      .json({ message: "Start date and leave type are required." });
  }

  if (isNaN(new Date(start_date)) || (end_date && isNaN(new Date(end_date)))) {
    return res.status(400).json({ message: "Invalid date format." });
  }

  if (start_date < todayString || (end_date && end_date < todayString)) {
    return res
      .status(400)
      .json({ message: "Start date and end date must be today or later." });
  }

  if (end_date && start_date > end_date) {
    return res
      .status(400)
      .json({ message: "End date cannot be earlier than start date." });
  }

  try {
    // ✅ Check for overlapping leaves for the same user
    const { Op } = db.Sequelize;

    const overlap = await db.applyleave.findOne({
      where: {
        user_id: user_id,
        [Op.or]: [
          {
            start_date: {
              [Op.between]: [start_date, end_date || start_date],
            },
          },
          {
            end_date: {
              [Op.between]: [start_date, end_date || start_date],
            },
          },
          {
            [Op.and]: [
              {
                start_date: {
                  [Op.lte]: start_date,
                },
              },
              {
                end_date: {
                  [Op.gte]: end_date || start_date,
                },
              },
            ],
          },
        ],
      },
    });

    if (overlap) {
      return res.status(409).json({
        message: "You already have a leave request in this date range.",
      });
    }

    // ✅ If no overlap, create new leave
    const result = await db.applyleave.create({
      user_id,
      start_date,
      end_date,
      comment,
      type,
      shortOutTime,
      shortInTime,
      apply_date: todayString,
      policytype: leaveTypepolicy,
    });

    // ✅ Log or notify (your custom logic)
    await findId(user_id, "Apply Leave");

    res.status(201).json({
      message: "Leave applied successfully",
      result,
    });
  } catch (error) {
    console.error("Error applying leave:", error);
    res.status(500).json({
      message: "An error occurred while applying for leave",
      error: error.message,
    });
  }
};

const AddLeaves = async (req, res) => {
  const {
    start_date,
    end_date,
    comment,
    type,
    shortOutTime,
    shortInTime,
    empid,
    userrole,
    leaveTypepolicy,
  } = req.body;

  const logid = req.query.logid;
  const logip = req.query.logip;

  const today = new Date();
  const todayString = today.toISOString().split("T")[0];
  const dateString = today.toISOString().split("T")[0];
  const timeString = today.toTimeString().split(" ")[0];

  if (!start_date || !type) {
    return res
      .status(400)
      .json({ message: "Start date and leave type are required." });
  }

  if (isNaN(new Date(start_date)) || (end_date && isNaN(new Date(end_date)))) {
    return res.status(400).json({ message: "Invalid date format." });
  }

  if (end_date && new Date(start_date) > new Date(end_date)) {
    return res
      .status(400)
      .json({ message: "End date cannot be earlier than start date." });
  }

  if (type === "ShortLeave") {
    if (!shortOutTime || !shortInTime) {
      return res.status(400).json({
        message:
          "Short Out Time and Short In Time are required for Short Leave.",
      });
    }

    const tempDate = new Date().toISOString().split("T")[0];
    const shortOutDateTime = new Date(`${tempDate}T${shortOutTime}:00`);
    const shortInDateTime = new Date(`${tempDate}T${shortInTime}:00`);

    if (isNaN(shortOutDateTime.getTime()) || isNaN(shortInDateTime.getTime())) {
      return res.status(400).json({ message: "Invalid time format." });
    }

    if (shortInTime < shortOutTime) {
      return res.status(400).json({
        message: "Short In Time cannot be earlier than Short Out Time.",
      });
    }
  }

  try {
    const user = await db.users.findOne({
      where: { emp_id: empid },
      attributes: ["id"],
    });

    if (!user) {
      return res
        .status(404)
        .json({ message: "User not found with the provided employee ID." });
    }

    const userId = user.id;
    const { Op } = db.Sequelize;

    const overlap = await db.applyleave.findOne({
      where: {
        user_id: userId,
        [Op.or]: [
          {
            start_date: {
              [Op.between]: [start_date, end_date || start_date],
            },
          },
          {
            end_date: {
              [Op.between]: [start_date, end_date || start_date],
            },
          },
          {
            [Op.and]: [
              { start_date: { [Op.lte]: start_date } },
              { end_date: { [Op.gte]: end_date || start_date } },
            ],
          },
        ],
      },
    });

    if (overlap) {
      return res.status(409).json({
        message: `User already has a leave request in this date range. Leave apply : ${overlap.apply_date}, Leave start and end date ${overlap.start_date} to ${overlap.end_date} status ${overlap.status}  `,
      });
    }

    const result = await db.applyleave.create({
      user_id: userId,
      start_date,
      end_date,
      comment,
      type,
      shortOutTime: type === "ShortLeave" ? shortOutTime : null,
      shortInTime: type === "ShortLeave" ? shortInTime : null,
      apply_date: todayString,
      status: "Approved",
      handleBy: userrole,
      policytype: leaveTypepolicy,
    });

    // Update today's attendance if leave starts today
  if (start_date === dateString) {
  const normalizedType = type.trim().toLowerCase();

  let status = "Leave"; // Default for Fullday
  if (normalizedType === "halfday") {
    status = "Halfday";
  } else if (normalizedType === "shortleave") {
    status = "ShortLeave";
  }

  const existingAttendance = await db.attendances.findOne({
    where: {
      user_id: userId,
      date: dateString,
    },
  });

  if (existingAttendance) {
    console.log("Updating Attendance with Status:", status);
    await db.attendances.update(
      {
        comment: "Leave Approved",
        status,
        leaveid: result.id,
        useragent: "Mozilla/5.0",
        leavetype: leaveTypepolicy,
      },
      {
        where: {
          user_id: userId,
          date: dateString,
        },
      }
    );
  } else {
    console.log("Creating Attendance with Status:", status);
    await db.attendances.create({
      user_id: userId,
      date: dateString,
      in_time: null,
      out_time: null,
      comment: "Leave Approved",
      status,
      leaveid: result.id,
      useragent: "Mozilla/5.0",
      leavetype: leaveTypepolicy,
    });
  }
}


    // Calculate total leave days (optional)
    const start = new Date(start_date);
    const end = end_date ? new Date(end_date) : new Date(start_date);
    const leaveDays = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;

    // Log success
    await db.logs.create({
      user_id: logid,
      api: "Add Leave",
      message: "Success",
      data: JSON.stringify({ result, leaveDays }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(201).json({
      message: "Leave applied successfully",
      result,
    });
  } catch (error) {
    console.error("Error applying leave:", error);

    await db.logs.create({
      user_id: logid,
      api: "Add Leave",
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(500).json({
      message: "An error occurred while applying for leave",
      error: error.message,
    });
  }
};

const showleaveDatanotification = async (req, res) => {
  try {
    const leaveRequests = await db.applyleave.findAll({
      include: [
        {
          model: db.users,
          as: "userDetails",
          required: true,
          attributes: ["first_name", "last_name", "emp_id"],
          where: {
            role: {
              [db.Sequelize.Op.notIn]: [1, 2],
            },
          },
        },
      ],
      where: {
        status: null,
      },
      order: [["id", "DESC"]],
    });

    const nullStatusCount = await db.applyleave.count({
      where: {
        status: null,
      },
    });

    res.json({ leaveRequests, nullStatusCount });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "An error occurred", error: error.message });
  }
};

const approveleave = async (req, res) => {
  const { id } = req.params;
  const role = req.query.role;
  const logid = req.query.logid;
  const logip = req.query.logip;

  if (!id || !role || !logid || !logip) {
    return res.status(400).json({ message: "Invalid input data." });
  }

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0]; // 'YYYY-MM-DD'
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    const leave = await db.applyleave.findOne({ where: { id } });

    if (!leave) {
      return res.status(404).json({ message: "Leave request not found." });
    }

    const { user_id, policytype, type, start_date } = leave;

    // ✅ Approve the leave request
    await db.applyleave.update(
      { status: "Approved", handleBy: role },
      { where: { id } }
    );

    // ✅ If today is same as leave start date → insert into attendance
    // ✅ If today is same as leave start date → insert/update attendance
    if (start_date === dateString) {
      let inTime = null;
      let outTime = null;
      let status = type === "Fullday" ? "Leave" : type;

      const existingAttendance = await db.attendances.findOne({
        where: {
          user_id,
          date: dateString,
        },
      });

      if (existingAttendance) {
        await db.attendances.update(
          {
            comment: "Leave Approved",
            status: status,
            leaveid: id,
            useragent: "Mozilla/5.0",
            leavetype: policytype,
          },
          {
            where: {
              user_id,
              date: dateString,
            },
          }
        );
      } else {
        await db.attendances.create({
          user_id,
          date: dateString,
          in_time: inTime,
          out_time: outTime,
          comment: "Leave Approved",
          status,
          leaveid: id,
          useragent: "Mozilla/5.0",
          leavetype: policytype,
        });
      }
    }

    // ✅ Log success
    await db.logs.create({
      user_id: logid,
      api: `Approve Leave/${id}`,
      message: "Success",
      data: JSON.stringify({ role, policytype, type }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    // ✅ Notify user if function exists
    if (typeof sendNotificationToUser === "function") {
      await sendNotificationToUser(
        user_id,
        "Leave Approved",
        "Your leave has been approved."
      );
    }

    return res.status(200).json({
      message: "Leave request approved successfully.",
    });
  } catch (error) {
    console.error("Approval error:", error.message);

    await db.logs.create({
      user_id: logid,
      api: `Approve Leave/${id}`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res
      .status(500)
      .json({ message: "An error occurred", error: error.message });
  }
};

const rejectleave = async (req, res) => {
  const { id } = req.params;
  const role = req.query.role;
  const logid = req.query.logid;
  const logip = req.query.logip;
  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];
  try {
    const result = await db.applyleave.update(
      { status: "Reject", handleBy: role },
      {
        where: { id: id },
      }
    );

    if (result[0] === 0) {
      return res.status(404).json({ message: "Leave request not found." });
    }

    await sendNotificationToUser(
      logid,
      "Leave Reject",
      "Your leave has been Reject"
    );
    res.status(200).json({ message: "Leave request approved successfully." });

    await db.logs.create({
      user_id: logid,
      api: `Reject Leave/${id}`,
      message: "Success",
      data: JSON.stringify(role),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "An error occurred", error: error.message });
    await db.logs.create({
      user_id: logid,
      api: `Reject Leave/${id}`,
      message: "Failed",
      data: JSON.stringify(role),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  }
};

const countLeaveNotifications = async (req, res) => {
  try {
    const count = await db.applyleave.count({
      where: {
        status: null,
        user_id: {
          [db.Sequelize.Op.in]: await db.users
            .findAll({
              where: { role: 3 },
              attributes: ["id"],
            })
            .then((users) => users.map((user) => user.id)),
        },
      },
    });
    res.status(200).json({ count });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "An error occurred", error: error.message });
  }
};

const showAllLeaveuser = async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const search = req.query.search || "";
  const status = req.query.status || "";
  const sortColumn = req.query.sort?.column || "id";
  const sortOrder = req.query.sort?.order || "asc";
  const leave = req.query.leave;
  const offset = (page - 1) * limit;

  const validSortColumns = [
    "id",
    "apply_date",
    "status",
    "first_name",
    "last_name",
    "middle_name",
    "emp_id",
  ];

  if (!validSortColumns.includes(sortColumn)) {
    return res.status(400).json({ message: "Invalid sort column" });
  }

  try {
    const leaveWhereConditions = {
      status: {
        [Op.ne]: null,
      },
      ...(status ? { status } : {}),
    };

    if (leave) {
      if (leave === "Approved") {
        leaveWhereConditions.status = "Approved";
      } else if (leave === "Rejected") {
        leaveWhereConditions.status = "Reject";
      } else if (leave === "Pending") {
        leaveWhereConditions.status = null;
      }
    }

    const leaveRequests = await db.applyleave.findAll({
      include: [
        {
          model: db.users,
          as: "userDetails",
          required: true,
          attributes: [
            "first_name",
            "last_name",
            "emp_id",
            "id",
            "middle_name",
          ],
          where: {
            [Op.or]: [
              Sequelize.where(
                Sequelize.fn(
                  "concat",
                  Sequelize.col("first_name"),
                  " ",
                  Sequelize.col("last_name")
                ),
                { [Op.like]: `%${search}%` }
              ),
              { emp_id: { [Op.like]: `%${search}%` } },
            ],
            role: {
              [Op.notIn]: [1, 2],
            },
          },
        },
      ],
      where: leaveWhereConditions,
      order: [
        [
          sortColumn === "first_name"
            ? Sequelize.col("userDetails.first_name")
            : sortColumn,
          sortOrder,
        ],
      ],
      limit,
      offset,
    });

    const total = await db.applyleave.count({
      include: [
        {
          model: db.users,
          as: "userDetails",
          required: true,
          attributes: [],
          where: {
            role: {
              [Op.notIn]: [1],
            },
          },
        },
      ],
      where: leaveWhereConditions,
    });

    // Extract user IDs from leaveRequests if needed
    const userIds = leaveRequests.map((leave) => leave.userDetails.id);

    res.json({ data: leaveRequests, totalCount: total, userIds });
  } catch (error) {
    console.error("Error fetching leave users:", error);
    res.status(500).json({ message: "Error fetching leave users" });
  }
};

const deleteleave = async (req, res) => {
  const id = req.params.id;
  const logid = req.query.logid;
  const logip = req.query.logip;

  try {
    const leaveApplication = await db.applyleave.findOne({
      where: { id: id },
      attributes: [
        "id",
        "user_id",
        "apply_date",
        "start_date",
        "end_date",
        "status",
        "type",
        "policytype",
      ],
    });

    if (!leaveApplication) {
      return res.status(404).json({ message: "Leave application not found" });
    }

    const { user_id, type, policytype, start_date, end_date, status } =
      leaveApplication;

    const result = await db.applyleave.destroy({ where: { id } });

    // ✅ Log the deletion
    const currentDate = new Date();
    await db.logs.create({
      user_id: logid,
      api: `Delete Leave/${id}`,
      message: "Success",
      ip: logip,
      data: JSON.stringify(leaveApplication),
      date: currentDate.toISOString().split("T")[0],
      time: currentDate.toTimeString().split(" ")[0],
    });

    res.status(200).json({
      message: "Leave application deleted successfully",
      result,
    });
  } catch (error) {
    console.error("Error deleting leave:", error);
    res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

const showAllLeave = async (req, res) => {
  const { id } = req.params;
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const month = parseInt(req.query.month, 10) || null;
  const year = parseInt(req.query.year, 10) || null;
  const startDate = req.query.startDate;
  const endDate = req.query.endDate;
  const offset = (page - 1) * limit;

  try {
    const where = { user_id: id };
    const conditions = [];

    if (month) {
      conditions.push(
        Sequelize.where(
          Sequelize.fn("MONTH", Sequelize.col("apply_date")),
          month
        )
      );
    }

    if (year) {
      conditions.push(
        Sequelize.where(Sequelize.fn("YEAR", Sequelize.col("apply_date")), year)
      );
    }

    if (startDate) {
      conditions.push({ apply_date: { [Op.gte]: startDate } });
    }

    if (endDate) {
      conditions.push({ apply_date: { [Op.lte]: endDate } });
    }

    if (conditions.length > 0) {
      where[Op.and] = conditions;
    }

    const userLeaves = await db.applyleave.findAndCountAll({
      where,
      offset,
      limit,
      order: [["id", "DESC"]],
    });

    res.json({
      totalCount: userLeaves.count,
      data: userLeaves.rows,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "An error occurred while fetching leaves." });
  }
};

const showLatestNotificationForId = async (req, res) => {
  const id = req.params.id;

  try {
    const result = await db.applyleave.findOne({
      where: { user_id: id },
      order: [["updatedAt", "DESC"]],
    });

    res.json(result ? [result] : []);
  } catch (error) {
    console.error("Error fetching leave notification:", error);
    res
      .status(500)
      .json({ message: "Internal Server Error", error: error.message });
  }
};

const allleavedownlaod = async (req, res) => {
  const logid = req.query.logid;
  const logip = req.query.logip;
  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];
  try {
    const results = await db.applyleave.findAll({
      include: [
        {
          model: db.users,
          as: "userDetails",
          attributes: ["first_name", "last_name", "emp_id", "email", "role"],
          required: true,
        },
      ],
      where: {
        "$userDetails.role$": { [Op.notIn]: [1, "Admin"] },
      },
    });

    const transformedResults = results.map((item) => {
      const applyleave = item.get({ plain: true });
      const user = applyleave.userDetails;

      return {
        fullname: `${user.first_name} ${user.last_name}`,
        email: user.email,
        emp_id: user.emp_id,
        apply_date: applyleave.apply_date,
        Start_Leave_date: applyleave.start_date,
        End_leave_Date: applyleave.end_date,
        Typeofleave: applyleave.type,
        status: applyleave.status,
      };
    });

    const csv = new Parser().parse(transformedResults);

    res.header("Content-Type", "text/csv");
    res.attachment("Attendance.csv");
    res.send(csv);

    await db.logs.create({
      user_id: logid,
      api: `Download Leave List`,
      message: "Success",
      data: JSON.stringify({ results }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Error querying the database");
    await db.logs.create({
      user_id: logid,
      api: `Download Leave List`,
      message: "Failed",
      data: JSON.stringify({ results }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  }
};

const hrshowleaveDatanotification = async (req, res) => {
  try {
    const leaveRequests = await db.applyleave.findAll({
      include: [
        {
          model: db.users,
          as: "userDetails",
          required: true,
          attributes: ["first_name", "last_name", "emp_id"],
          where: {
            role: {
              [db.Sequelize.Op.notIn]: [1, 2],
            },
          },
        },
      ],
      where: {
        status: null,
      },
      order: [["id", "DESC"]],
    });

    const nullStatusCount = await db.applyleave.count({
      where: {
        status: null,
      },
    });

    res.json({ leaveRequests, nullStatusCount });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "An error occurred", error: error.message });
  }
};

module.exports = {
  applyleave,
  approveleave,
  rejectleave,
  showleaveDatanotification,
  showAllLeaveuser,
  countLeaveNotifications,
  deleteleave,
  showAllLeave,
  showLatestNotificationForId,
  allleavedownlaod,
  AddLeaves,
  hrshowleaveDatanotification,
  CheckAvailableLeave,
};
