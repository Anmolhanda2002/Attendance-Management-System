const db = require("../Connection")
async function logs(logid, logip, api, message, data) {
  const currentDate = new Date();
  try {
    await db.logs.create({
      user_id: logid,
      api: api,
      message: message,
      data: JSON.stringify(data), // fixed
      ip: logip,
      date: currentDate.toISOString().split("T")[0],
      time: currentDate.toTimeString().split(" ")[0],
    });
  } catch (err) {
    console.error("Error in logs function:", err);
  }
}

module.exports = logs;