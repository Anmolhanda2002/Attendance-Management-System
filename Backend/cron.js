const cron = require("node-cron");
const checkLeaveTable = require("./LeaveTableSet");
const checkEmployeePolicyleaveTable = require("./CronScript/EmployeeLeavePolicyscript");
const syncApprovedLeavesToAttendance = require("./CronScript/LeaveOverWriteScript");
const DeleteLogsScript = require("./CronScript/DeleteLogs");
const ShortLeave = require("./CronScript/ShortLeavetoCasualLeave");
const RemaningAbsent = require("./CronScript/MarkAbsentScript");

const startCrons = () => {
  console.log("✅ Cron jobs initialized...");

  cron.schedule(" 0 0 * * *", async () => {
    try {
      await checkLeaveTable();

      await syncApprovedLeavesToAttendance();
      // await ShortLeave();
      await DeleteLogsScript();
    } catch (error) {
      console.error("❌ Leave table cron job failed:", error.message);
    }
  });

  //mark absent every night 11 58 pm
  cron.schedule("58 23 * * *", async () => {
    try {
      await RemaningAbsent();
    } catch (error) {
      console.error("❌ Absent table cron job failed:", error.message);
    }
  });

  cron.schedule("0 0 1 1,7 *", async () => {
    console.log("🔄 Running leave policy reset at", new Date().toISOString());
    try {
      await checkEmployeePolicyleaveTable();
      console.log("✅ Leave policy reset successfully.");
    } catch (error) {
      console.error("❌ Leave policy reset failed:", error.message);
    }
  });
};

module.exports = startCrons;
