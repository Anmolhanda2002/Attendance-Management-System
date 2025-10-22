const { Sequelize, Op } = require("sequelize");
const db = require("../Connection");
const moment = require("moment");
const moments = require("moment-timezone");
const NotificationService = require("../Firebase/Services/NotificationServices");
const { auth } = require("firebase-admin");
const { CookieLengthGenerator } = require("../utils/CookiesSetup");
const crypto = require("crypto");
const { encrypt, decrypt } = require("../utils/encryption");
const findemployeedetail = async (req, res) => {
  const id = req.params.id;
  const today = new Date().toISOString().split("T")[0];
  try {
    const user = await db.users.findOne({
      where: { id: id },
      include: [
        {
          model: db.roles,
          as: "roleDetails",
          attributes: ["id", "role"],
        },
        {
          model: db.attendances,
          as: "attendances",
          where: { date: today },
          order: [["date", "DESC"]],
          limit: 1,
          attributes: ["in_time", "out_time", "date", "status"],
        },
      ],
    });

    if (user) {
      const response = {
        id: user.id,
        email: user.email,
        role: user.roleDetails,
        attendance: user.attendances.length > 0 ? user.attendances[0] : null, // Get today's attendance or null
      };
      res.json({ success: true, user: response });
    } else {
      res.json({ success: false, message: "No user found" });
    }
  } catch (error) {
    console.error("Error fetching user details:", error);
    res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

const userattendance = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const today = moment().format("YYYY-MM-DD");

  if (isNaN(id)) {
    return res
      .status(400)
      .json({ success: false, message: "Invalid user ID." });
  }

  try {
    const attendance = await db.attendances.findOne({
      where: {
        user_id: id,
        date: today,
      },
    });

    const userleave = await db.Employeeleavepolicy.findOne({
      where: {
        userid: id,
      },
    });

    // ✅ Always respond with JSON even if both are null
    return res.status(200).json({
      success: true,
      attendance: attendance || null,
      userleave: userleave || null,
      message: "Data fetched successfully.",
    });
  } catch (error) {
    console.error("❌ Error fetching attendance:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching attendance and leave data.",
    });
  }
};

const convertTo24Hour = (timeStr) => {
  const [time, modifier] = timeStr.split(" ");
  let [hours, minutes, seconds] = time.split(":");

  if (modifier === "PM" && hours !== "12") {
    hours = parseInt(hours, 10) + 12;
  }
  if (modifier === "AM" && hours === "12") {
    hours = "00";
  }

  return `${hours.padStart(2, "0")}:${minutes.padStart(
    2,
    "0"
  )}:${seconds.padStart(2, "0")}`;
};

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

    // ✅ If Employee, notify HR/Admin (only if allow_notification = 1)
    if (userRole === "Employee") {
      const fcmTokens = await getFCMTokensForRoles(["HR", "Admin"]);

      if (fcmTokens.length > 0) {
        // console.log("Sending notification to HR/Admin:", fcmTokens);
        await NotificationService.sendNotification(
          fcmTokens,
          user.email,
          description
        );
      } else {
        // console.log("No HR/Admin users with notifications enabled, skipping.");
      }
    }
    // ✅ If HR, notify Admin (only if allow_notification = 1)
    else if (userRole === "HR") {
      // console.log(
      //   "User role is HR, looking for Admin users with notifications enabled."
      // );

      // Find Admin users with allow_notification = 1
      const fcmTokens = await getFCMTokensForRoles(["Admin"]);

      if (fcmTokens.length > 0) {
        // console.log("Sending notification to Admin:", fcmTokens);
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

const checkAdminAuth = async (adminid, admintoken) => {
  if (!adminid || !admintoken) return false;

  const admin = await db.users.findOne({
    where: {
      id: adminid,
      token: admintoken,
      role: { [Op.or]: [1, "1"] }, // ✅ match both number and string
    },
  });

  return !!admin; // true if found, false otherwise
};

const MarkAttendance = async (req, res) => {
  const id = req.params.id;
  const { logid, logip, useragent, adminid, admintoken } = req.body;

  // // cookiee code
  // if (id) {
  //   const authorizeduser = await db.AuthorithedEmployee.findOne({
  //     where: { userId: id },
  //   });

  //   if (!authorizeduser) {
  //     return res.json({
  //       success: false,
  //       activateCode: false,
  //       message: { error: "not activate code in database" },
  //     });
  //   }
  // }

  // ACTIVATE CODE CODE

  // cookiee code end

  // attendance mark in code
  const today = moments().tz("Asia/Kolkata").format("YYYY-MM-DD");

  const previousDay = moments()
    .tz("Asia/Kolkata")
    .subtract(1, "days")
    .format("YYYY-MM-DD");
  const dateStrings = moments().tz("Asia/Kolkata").format("YYYY-MM-DD");
  const timeStrings = moments().tz("Asia/Kolkata").format("HH:mm:ss");

  if (!id || !logid) {
    return res.status(400).json({
      success: false,
      message: "Missing required parameters.",
    });
  }

  try {
    //mobile devicestart

    const isMobile = /Android|iPhone|iPad|iPod/i.test(useragent);

    //mobile device end

    const isAdmin = await checkAdminAuth(adminid, admintoken);
    // console.log(isAdmin);
    if (!isAdmin) {
      // console.log("runnig cookie");

      //mobile start
      if (isMobile) {
        return res.status(403).json({
          success: false,
          message:
            "You cannot mark attendance on a mobile device. Please use a desktop or laptop.",
        });
      }

      //mobile end
      const encryptedTokenFromCookie = req.cookies.attendance_token;

      // 1. Get auth token record
      const authUser = await db.userauthenticate.findOne({
        where: { user_id: id },
      });

      // 2. First-time: If no cookie + no token in DB → generate
      if (!encryptedTokenFromCookie && !authUser) {
        const rawToken = crypto.randomBytes(32).toString("hex");
        const encryptedToken = encrypt(rawToken);

        // Save token for user
        await db.userauthenticate.create({
          user_id: id,
          trusted_token: encryptedToken,
        });

        // Set cookie on this device
        res.cookie("attendance_token", encryptedToken, {
          httpOnly: true,
          secure: true,
          sameSite: "Strict",
          maxAge: 1000 * 60 * 60 * 24 * 365 * 40,
        });

        console.log("✅ New device trusted and token stored.");
      }

      // 3. Token exists: validate cookie vs DB
      else if (encryptedTokenFromCookie && authUser?.trusted_token) {
        try {
          const decryptedCookieToken = decrypt(encryptedTokenFromCookie);
          const decryptedDBToken = decrypt(authUser.trusted_token);

          if (decryptedCookieToken !== decryptedDBToken) {
            return res.status(401).json({
              success: false,
              authenticate: false,
              message:
                "This device is not authenticated. Please request HR to authenticate this device.",
            });
          }

          // ✅ Proceed — device is trusted
        } catch (err) {
          return res.status(400).json({
            success: false,
            message: "Invalid token format.",
          });
        }
      }

      // 4. Missing one of the tokens → block access
      else {
        return res.status(401).json({
          success: false,
          authenticate: false,
          message:
            "This device is not authenticated. Please request HR to authenticate this device.",
        });
      }
    }
    const incompleteRecords = await db.attendances.findAll({
      where: {
        user_id: id,
        out_time: null,
        date: { [Op.lt]: today },
        [Op.or]: [
          { status: null },
          {
            status: {
              [Op.notIn]: [
                "Leave",
                "Present",
                "Absent",
                "Halfday",
                "ShortLeave",
              ],
            },
          },
        ],
      },
      attributes: ["date"],
      order: [["date"]],
    });

    // console.log(incompleteRecords);
    if (incompleteRecords.length > 0) {
      const missingDates = incompleteRecords.map((record) => record.date);
      return res.status(400).json({
        success: false,
        message: `Incomplete attendance found on previous dates: ${missingDates.join(
          ", "
        )}`,
        userId: id,
        today,
        missingDates,
      });
    }

    // Check for leave records
    // const leaveRecord = await db.attendances.findOne({
    //   where: {
    //     status: "Leave",
    //     user_id: id,
    //     date: today,
    //     // [Op.or]: [
    //     //   {
    //     //     [Op.and]: [
    //     //       { start_date: { [Op.lte]: today } },
    //     //       { end_date: { [Op.gte]: today } },
    //     //     ],
    //     //   },
    //     // ],
    //   },
    // });
    // console.log(leaveRecord);

    // if (leaveRecord) {
    //   return res.status(400).json({
    //     success: false,
    //     message: "Attendance cannot be marked because you are on leave today.",
    //   });
    // }

    const todayRecord = await db.attendances.findOne({
      where: { user_id: id, date: today },
    });

    // if (todayRecord && todayRecord.status === "Leave") {
    //   return res.status(400).json({
    //     success: false,
    //     message: "Attendance cannot be marked because status is set to Leave.",
    //   });
    // }

    const user = await db.users.findOne({ where: { id } });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

if (user.userslot) {
  const currentTime = moments().tz("Asia/Kolkata").format("HH:mm:ss");

  if (!todayRecord) {
    // 🟢 First record for today
    const newAttendanceRecord = await db.attendances.create({
      user_id: id,
      date: today,
      in_time: currentTime,
      slot_time: JSON.stringify([{ in_time: currentTime, out_time: null }]),
      last_action: "in",
      useragent: useragent,
    });

    // console.log("🟢 New Record Created:", newAttendanceRecord.toJSON());
    return res.json({
      success: true,
      message: "✅ Successfully marked attendance (IN)",
      data: newAttendanceRecord,
    });
  } else {
    let slot_time = [];

    try {
      if (todayRecord.slot_time) {
        let parsed = JSON.parse(todayRecord.slot_time);
        if (typeof parsed === "string") parsed = JSON.parse(parsed);
        if (Array.isArray(parsed)) slot_time = parsed;
      }
    } catch (e) {
      slot_time = [];
    }

    let actionMessage = "";

    // 🟡 Check last slot
    if (slot_time.length > 0 && slot_time[slot_time.length - 1].out_time === null) {
      // Update OUT time
      slot_time[slot_time.length - 1].out_time = currentTime;
      await todayRecord.update({
        slot_time: JSON.stringify(slot_time),
        last_action: "out",
      });
      actionMessage = "✅ Successfully marked attendance (OUT)";
      // console.log("🔴 OUT updated:", slot_time);
    } else {
      // Create a new IN slot
      slot_time.push({
        in_time: currentTime,
        out_time: null,
      });
      await todayRecord.update({
        slot_time: JSON.stringify(slot_time),
        last_action: "in",
      });
      actionMessage = "✅ Successfully marked attendance (IN)";
      // console.log("🟢 IN created:", slot_time);
    }

    // Return updated full record
    const updatedRecord = await db.attendances.findByPk(todayRecord.id);
    // console.log("✅ Final Record:", updatedRecord.toJSON());
    return res.json({
      success: true,
      message: actionMessage,
      data: updatedRecord,
    });
  }
}

else {
      if (todayRecord && todayRecord.status === "Absent") {
        return res.status(400).json({
          success: false,
          message:
            "You cannot mark attendance. You are marked as Absent today. Please contact HR or Admin.",
        });
      }

      if (todayRecord) {
        if (todayRecord.in_time && todayRecord.out_time === null) {
          const outtime = moments().tz("Asia/Kolkata").format("HH:mm:ss");
          todayRecord.out_time = outtime;
          todayRecord.useragent = useragent;
          // console.log("useragent", useragent);
          await todayRecord.save();
          const recordWithUserAgent = {
            ...todayRecord.toJSON(),
          };
          await db.logs.create({
            user_id: logid,
            api: `Mark Attendance`,
            message: "Success - Out time marked",
            data: JSON.stringify(`${recordWithUserAgent}`),
            ip: logip,
            date: dateStrings,
            time: timeStrings,
          });

          return res.json({ success: true, record: todayRecord });
        } else if (
          todayRecord.in_time === null &&
          todayRecord.out_time === null
        ) {
          // Marking the in time
          const intime = moments().tz("Asia/Kolkata").format("HH:mm:ss");
          todayRecord.in_time = intime;
          todayRecord.out_time = null;
          todayRecord.status = null;
          todayRecord.leavetype = null;
          // Default status to Present
          await todayRecord.save();

          await db.logs.create({
            user_id: logid,
            api: `Mark Attendance`,
            message: "Success - In time marked",
            data: JSON.stringify(`${todayRecord}`),
            ip: logip,
            date: dateStrings,
            time: timeStrings,
          });

          return res.json({ success: true, record: todayRecord });
        } else {
          return res.status(400).json({
            success: false,
            message: "Attendance already fully marked for today.",
          });
        }
      } else {
        // Create a new attendance record if none exists
        const intime = moments().tz("Asia/Kolkata").format("HH:mm:ss");
        // console.log("anmolusragent", useragent);
        const newAttendanceRecord = await db.attendances.create({
          user_id: id,
          date: today,
          in_time: intime,
          useragent: useragent,
          out_time: null,
        });

        await findId(logid, "Mark attendance");
        await db.logs.create({
          user_id: logid,
          api: `Mark Attendance`,
          message: "Success - New record created",
          data: JSON.stringify({
            ...newAttendanceRecord.toJSON(),
          }),
          ip: logip,
          date: dateStrings,
          time: timeStrings,
        });

        return res.json({ success: true, record: newAttendanceRecord });
      }
    }
  } catch (error) {
    console.error(error);
    await db.logs.create({
      user_id: logid,
      api: `Mark Attendance`,
      message: "Failed",
      data: JSON.stringify(error.message || "Failed Attendance"),
      ip: logip,
      date: dateStrings,
      time: timeStrings,
    });
    return res.status(500).json({
      success: false,
      message: "An error occurred while marking attendance.",
    });
  }
};

// const UnmarkAttendance = async (req, res) => {
//     const { id } = req.params;
//     const { logid, logip } = req.body; // Access logid and logip from req.body
//     let dateString, timeStrings;

//     try {
//         const outtime = moment();
//         const timeString = outtime.format('HH:mm:ss');

//         const latestRecord = await db.attendances.findOne({
//             where: { user_id: id },
//             order: [['date', 'DESC'], ['id', 'DESC']]
//         });

//         if (!latestRecord) {
//             return res.status(404).json({ success: false, message: "Attendance record not found" });
//         }

//         const [updatedRows] = await db.attendances.update(
//             { out_time: timeString },
//             { where: { id: latestRecord.id } }
//         );

//         if (updatedRows === 0) {
//             return res.status(500).json({ success: false, message: "Failed to update attendance record" });
//         }

//         const updatedRecord = await db.attendances.findOne({
//             where: { id: latestRecord.id }
//         });

//         const recordDate = updatedRecord.date;
//         console.log("Record Date:", recordDate);

//         const inTimeString = `${recordDate}T${convertTo24Hour(updatedRecord.in_time)}`;
//         const outTimeString = `${recordDate}T${convertTo24Hour(timeString)}`;

//         console.log("In Time String:", inTimeString);
//         console.log("Out Time String:", outTimeString);

//         const inTime = moment(inTimeString);
//         const outTime = moment(outTimeString);

//         if (!inTime.isValid() || !outTime.isValid()) {
//             return res.status(400).json({ success: false, message: "Invalid date or time format" });
//         }

//         const diffMs = outTime.diff(inTime);
//         const diffHours = diffMs / (1000 * 60 * 60);

//         let status = '';
//         if (diffHours > 6) {
//             status = 'Present';
//         } else if (diffHours <= 6 && diffHours >= 4) {
//             status = 'Halfday';
//         } else {
//             status = 'Absent';
//         }

//         await db.attendances.update(
//             { status },
//             { where: { id: latestRecord.id } }
//         );

//         const currentDate = new Date();
//         dateString = currentDate.toISOString().split('T')[0];
//         timeStrings = currentDate.toTimeString().split(' ')[0];

//         await db.logs.create({
//             user_id: logid,
//             api: `Logout Attendance`,
//             message: "Success",
//             data: JSON.stringify("Success"),
//             ip: logip,
//             date: dateString,
//             time: timeStrings,
//         });

//         return res.json({ success: true, record: { ...updatedRecord.toJSON(), status } });
//     } catch (error) {
//         console.error("Error updating attendance:", error);
//         await db.logs.create({
//             user_id: logid,
//             api: `Logout Attendance`,
//             message: "Failed",
//             data: JSON.stringify("Error occurred"),
//             ip: logip,
//             date: dateString || new Date().toISOString().split('T')[0],
//             time: timeStrings || new Date().toTimeString().split(' ')[0],
//         });
//         return res.status(500).json({ success: false, message: "An error occurred while updating attendance" });
//     }
// };

const UnmarkAttendance = async (req, res) => {
  const { id } = req.params;
  const { logid, logip, useragent, adminid, admintoken } = req.body; // Access logid and logip from req.body
  let dateString, timeStrings;

  try {
    // mobile device start

    const isMobile = /Android|iPhone|iPad|iPod/i.test(useragent);

    //mobile decie end

    // Set `outtime` to the current time in IST
    const isAdmin = await checkAdminAuth(adminid, admintoken);
    if (!isAdmin) {
      if (isMobile) {
        return res.status(403).json({
          success: false,
          message:
            "You cannot mark attendance on a mobile device. Please use a desktop or laptop.",
        });
      }

      const encryptedTokenFromCookie = req.cookies.attendance_token;

      // 1. Get auth token record
      const authUser = await db.userauthenticate.findOne({
        where: { user_id: id },
      });

      // 2. First-time: If no cookie + no token in DB → generate
      if (!encryptedTokenFromCookie && !authUser) {
        const rawToken = crypto.randomBytes(32).toString("hex");
        const encryptedToken = encrypt(rawToken);

        // Save token for user
        await db.userauthenticate.create({
          user_id: id,
          trusted_token: encryptedToken,
        });

        // Set cookie on this device
        res.cookie("attendance_token", encryptedToken, {
          httpOnly: true,
          secure: true, // ✅ true in production (with HTTPS)
          sameSite: "Strict",
          maxAge: 1000 * 60 * 60 * 24 * 365 * 40,
        });

        console.log("✅ New device trusted and token stored.");
      }

      // 3. Token exists: validate cookie vs DB
      else if (encryptedTokenFromCookie && authUser?.trusted_token) {
        try {
          const decryptedCookieToken = decrypt(encryptedTokenFromCookie);
          const decryptedDBToken = decrypt(authUser.trusted_token);

          if (decryptedCookieToken !== decryptedDBToken) {
            return res.status(401).json({
              success: false,
              authenticate: false,
              message:
                "This device is not authenticated. Please request HR to authenticate this device.",
            });
          }

          // ✅ Proceed — device is trusted
        } catch (err) {
          return res.status(400).json({
            success: false,
            message: "Invalid token format.",
          });
        }
      }

      // 4. Missing one of the tokens → block access
      else {
        return res.status(401).json({
          success: false,
          authenticate: false,
          message:
            "This device is not authenticated. Please request HR to authenticate this device.",
        });
      }
    }
    const outtime = moment().tz("Asia/Kolkata");
    const timeString = outtime.format("HH:mm:ss");
    const todayDateString = outtime.format("YYYY-MM-DD");
    ``;
    const latestRecord = await db.attendances.findOne({
      where: {
        user_id: id,
        date: todayDateString,
      },
      order: [["id", "DESC"]],
    });

    if (!latestRecord) {
      return res
        .status(404)
        .json({ success: false, message: "Attendance record not found" });
    }

    const user = await db.users.findOne({ where: { id } });

if (user.userslot) {
  let slot_time = [];

  try {
    if (latestRecord.slot_time) {
      let parsed = JSON.parse(latestRecord.slot_time);
      if (typeof parsed === "string") parsed = JSON.parse(parsed);
      if (Array.isArray(parsed)) slot_time = parsed;
    }
  } catch (e) {
    slot_time = [];
  }

  let updatedOutTime = null;

  // ✅ Update OUT time
  if (slot_time.length > 0 && slot_time[slot_time.length - 1].out_time === null) {
    slot_time[slot_time.length - 1].out_time = timeString;
    updatedOutTime = timeString; // store last OUT
    console.log("🟡 Updated last OUT:", slot_time);
  } else {
    // ❌ No open slot → just create a new one (edge case)
    slot_time.push({ in_time: timeString, out_time: null });
    console.log("🟢 Added new slot (edge case):", slot_time);
  }

  // ✅ Calculate total worked hours across all slots
  let totalMs = 0;
  slot_time.forEach((slot) => {
    if (slot.in_time && slot.out_time) {
      const inTime = moment(slot.in_time, "HH:mm:ss");
      const outTime = moment(slot.out_time, "HH:mm:ss");
      if (inTime.isValid() && outTime.isValid()) {
        totalMs += outTime.diff(inTime);
      }
    }
  });

  const totalHours = totalMs / (1000 * 60 * 60);
  console.log("⏳ Total worked hours:", totalHours);

  // ✅ Set status based on rules
  let status = "";
  if (totalHours >= 8) {
    status = "Present";
  } else if (totalHours >= 6) {
    status = "ShortLeave";
  } else if (totalHours >= 4) {
    status = "Halfday";
  } else {
    status = "Absent";
  }

  // ✅ Update DB (also update main out_time field)
  await latestRecord.update({
    slot_time: JSON.stringify(slot_time),
    out_time: updatedOutTime,   // ✅ set the last OUT-time here
    last_action: "out",
    status,
    useragent,
  });

  return res.json({
    success: true,
    message: "OUT-time updated successfully, Attendance marked",
    totalHours,
    status,
    record: latestRecord,
  });
}

 else {
      const [updatedRows] = await db.attendances.update(
        { out_time: timeString, useragent },
        { where: { id: latestRecord.id } }
      );

      if (updatedRows === 0) {
        return res.status(500).json({
          success: false,
          message: "Failed to update attendance record",
        });
      }

      const updatedRecord = await db.attendances.findOne({
        where: { id: latestRecord.id },
      });

      const recordDate = updatedRecord.date;

      console.log(updatedRecord.in_time);
      const inTimeString = `${recordDate}T${convertTo24Hour(
        updatedRecord.in_time
      )}`;
      console.log("inTimeString", inTimeString);
      const outTimeString = `${recordDate}T${convertTo24Hour(
        updatedRecord.out_time
      )}`;

      const inTime = moment(inTimeString);
      const outTime = moment(outTimeString);

      if (!inTime.isValid() || !outTime.isValid()) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid date or time format" });
      }

      const diffMs = outTime.diff(inTime);
      const diffHours = diffMs / (1000 * 60 * 60);

      let status = "";
      if (diffHours >= 8) {
        status = "Present";
      } else if (diffHours <= 6 && diffHours >= 4) {
        status = "Halfday";
      } else if (diffHours < 8 && diffHours >= 6) {
        status = "ShortLeave";
      } else {
        status = "Absent";
      }

      await db.attendances.update(
        { status },
        { where: { id: latestRecord.id } }
      );

      if (status === "ShortLeave" || status === "Halfday") {
        const currentDates = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

        const appliedLeave = await db.applyleave.findOne({
          where: {
            user_id: latestRecord.user_id,
            [Op.or]: [
              { start_date: currentDates },
              {
                start_date: { [Op.lte]: currentDates },
                end_date: { [Op.gte]: currentDates },
              },
            ],
          },
        });

        if (appliedLeave) {
          await db.attendances.update(
            { leavetype: appliedLeave.policytype },
            { where: { id: latestRecord.id, date: currentDates } }
          );
        } else {
          await db.attendances.update(
            { leavetype: "casualleave" },
            { where: { id: latestRecord.id } }
          );
        }
      }

      const currentDate = moment().tz("Asia/Kolkata");
      dateString = currentDate.format("YYYY-MM-DD");
      timeStrings = currentDate.format("HH:mm:ss");

      await findId(logid, "logout attendance");
      await db.logs.create({
        user_id: logid,
        api: `Logout Attendance`,
        message: "Success",
        data: JSON.stringify({ ...updatedRecord.toJSON() }),
        ip: logip,
        date: dateString,
        time: timeStrings,
      });

      return res.json({
        success: true,
        record: { ...updatedRecord.toJSON(), status },
      });
    }
  } catch (error) {
    console.error("Error updating attendance:", error);
    await db.logs.create({
      user_id: logid,
      api: `Logout Attendance`,
      message: "Failed",
      data: JSON.stringify("Error occurred"),
      ip: logip,
      date: dateString || moment().tz("Asia/Kolkata").format("YYYY-MM-DD"),
      time: timeStrings || moment().tz("Asia/Kolkata").format("HH:mm:ss"),
    });
    return res.status(500).json({
      success: false,
      message: error,
    });
  }
};

const Getattendance = async (req, res) => {
  const { id } = req.params;
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const startDate = req.query.startDate ? new Date(req.query.startDate) : null;
  const endDate = req.query.endDate ? new Date(req.query.endDate) : null;
  const status = req.query.status || null;
  const offset = (page - 1) * limit;

  try {
    const where = { user_id: id };
    const conditions = [];

    const users = await db.users.findOne({ where: { id } });
    if (!users) {  
      return res.status(404).json({ error: "User not found" });}
    // conditions.push({ in_time: { [Op.ne]: null } });

    if (startDate) {
      conditions.push({ date: { [Op.gte]: startDate } });
    }
    if (endDate) {
      conditions.push({ date: { [Op.lte]: endDate } });
    }
    if (status) {
      conditions.push({ status });
    }

    if (conditions.length > 0) {
      where[Op.and] = conditions;
    }

    const user = await db.attendances.findAndCountAll({
      where,
      offset,
      limit,
      order: [["date", "DESC"]],
    });

    const rows = user.rows.map(r => {
  const record = r.toJSON(); // convert Sequelize instance to plain object
  try {
    record.slot_time = JSON.parse(record.slot_time); // parse once
  } catch (e) {
    record.slot_time = []; // fallback
  }
  return record;
});

    res.json({
      totalCount: user.count, // total matching rows
      data: rows, // rows for current page
      count: user.rows.length, // rows in this page only
      user: users, // user details
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

const viewGetattendance = async (req, res) => {
  const { id } = req.params;

  try {
    const startDate = moment().subtract(7, "days").startOf("day").toDate();
    const endDate = moment().endOf("day").toDate();

    const where = {
      user_id: id,
      date: {
        [Op.between]: [startDate, endDate],
      },
    };

    const user = await db.attendances.findAndCountAll({
      where,
      order: [["date", "DESC"]],
    });

    res.json({
      totalCount: user.count,
      data: user.rows,
    });
  } catch (error) {
    console.error("Error fetching attendance records:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

const employeeLeaveShowNotification = async (req, res) => {
  const { userid } = req.query;

  try {
    const leaves = await db.applyleave.findAll({
      where: {
        user_id: userid,
        status: { [Op.not]: null }, // ✅ Only include records with non-null status
        [Op.or]: [{ seenuser: null }, { seenuser: 0 }],
      },
      include: [
        {
          model: db.users,
          as: "userDetails",
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    res.status(200).json({ leaveNotifications: leaves });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const markNotificationsSeen = async (req, res) => {
  const { userid } = req.body;

  try {
    await db.applyleave.update(
      { seenuser: 1 },
      {
        where: {
          user_id: userid,
          status: { [db.Sequelize.Op.not]: null }, //  status IS NOT NULL
          [db.Sequelize.Op.or]: [{ seenuser: null }, { seenuser: 0 }],
        },
      }
    );

    res.status(200).json({ message: "Notifications marked as seen." });
  } catch (error) {
    console.error("Error marking notifications seen:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const getemployeeNotificationCount = async (req, res) => {
  const { userid } = req.query;

  try {
    const count = await db.applyleave.count({
      where: {
        user_id: userid,
        status: { [Op.not]: null },
        [Op.or]: [{ seenuser: null }, { seenuser: 0 }],
      },
    });

    res.status(200).json({ count });
  } catch (error) {
    console.error("Error counting notifications:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const requestotpfordevice = async (req, res) => {
  const { userid, useragent } = req.query;
  try {
    if (!userid) {
      return res.status(404).json({ message: "Required User ID " });
    }
  } catch (error) {}
};

const CreateOtpAuthEmployeeDevice = async (req, res) => {
  const { userid } = req.query;

  try {
    if (!userid) {
      return res.status(400).json({ message: "User ID is required." });
    }

    // Check if user exists in authencatemployee table
    let userAuth = await db.userauthenticate.findOne({
      where: { user_id: userid },
    });

    // Generate 4-digit OTP
    const otp = Math.floor(1000 + Math.random() * 9000).toString();

    // Set OTP expiry to 10 minutes from now as a string (ISO format)
    const expiryTime = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    //const expiryTime = new Date(Date.now() + 10 * 1000).toISOString();
    if (!userAuth) {
      // Create new entry
      await db.userauthenticate.create({
        user_id: userid,
        Otp: otp,
        Otp_expire: expiryTime,
        trusted_token: null,
      });
    } else {
      // Update existing entry
      await db.userauthenticate.update(
        {
          Otp: otp,
          Otp_expire: expiryTime,
        },
        { where: { user_id: userid } }
      );
    }

    return res.status(200).json({
      success: true,
      message: "OTP generated successfully",
      otp, // ⚠️ For testing only. Remove in production.
      expires_at: expiryTime,
    });
  } catch (error) {
    console.error("Error generating OTP:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const verifyOtpAuthencatedevice = async (req, res) => {
  const { userid, otp } = req.body;
  const existingToken = req.cookies.attendance_token;

  if (!userid || !otp) {
    return res.status(400).json({ message: "User ID and OTP are required." });
  }

  try {
    res.clearCookie("attendance_token", {
      httpOnly: true,
      secure: true,
      sameSite: "Strict",
    });

    const authUser = await db.userauthenticate.findOne({
      where: { user_id: userid },
    });

    if (!authUser || !authUser.Otp) {
      return res
        .status(404)
        .json({ message: "OTP not found. Please request a new one." });
    }

    if (authUser.Otp !== otp) {
      return res.status(401).json({ message: "Invalid OTP." });
    }

    // ✅ Check if OTP is expired using Otp_expire
    const now = new Date();
    const expiry = new Date(authUser.Otp_expire);

    if (now > expiry) {
      return res
        .status(410)
        .json({ message: "OTP expired. Please request a new one." });
    }

    // 🔐 Generate and store new trusted token
    const rawToken = crypto.randomBytes(32).toString("hex");
    const encryptedToken = encrypt(rawToken);

    await db.userauthenticate.update(
      { trusted_token: encryptedToken },
      { where: { user_id: userid } }
    );

    res.cookie("attendance_token", encryptedToken, {
      httpOnly: true,
      secure: true,
      sameSite: "Strict",
      maxAge: 1000 * 60 * 60 * 24 * 365 * 40,
    });

    return res.status(200).json({
      success: true,
      message: "OTP verified. Device authenticated and trusted token created.",
    });
  } catch (err) {
    console.error("OTP verification error:", err);
    return res.status(500).json({ message: "Internal server error." });
  }
};

module.exports = {
  findemployeedetail,
  userattendance,
  MarkAttendance,
  UnmarkAttendance,
  Getattendance,
  viewGetattendance,
  employeeLeaveShowNotification,
  markNotificationsSeen,
  getemployeeNotificationCount,
  CreateOtpAuthEmployeeDevice,
  verifyOtpAuthencatedevice,
};
