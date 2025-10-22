const db = require("../Connection");

const deleteOldLogs = async () => {
  try {
    const logSetting = await db.settingtable.findOne({
      where: {
        setting_name: "logs Delete",
        dependent_table: "logs",
      },
    });

    if (!logSetting) {
      //console.log("No setting found. No logs deleted.");
      return;
    }

    const keepCount = parseInt(logSetting.value, 10);

    if (keepCount === 0) {
      //   console.log("Keep all logs. No logs deleted.");
      return;
    }

    const totalLogs = await db.logs.count();

    if (totalLogs <= keepCount) {
      //   console.log(`Total logs (${totalLogs}) <= keepCount (${keepCount}). Nothing to delete.`);
      return;
    }

    const logsToDelete = totalLogs - keepCount;

    // ✅ Find oldest logs by ID
    const oldLogs = await db.logs.findAll({
      order: [["id", "ASC"]], // <-- Order by ID instead of createdAt
      limit: logsToDelete,
    });

    const idsToDelete = oldLogs.map((log) => log.id);

    await db.logs.destroy({
      where: {
        id: idsToDelete,
      },
    });

    // console.log(`Deleted ${logsToDelete} old logs. Kept newest ${keepCount}.`);
  } catch (error) {
    console.error("Error deleting old logs:", error);
  }
};

module.exports = deleteOldLogs;
