const { Op } = require("sequelize");
const db = require("../Connection");
const { Parser } = require("json2csv");
const logger = require("../utils/LogsFunction");
const moment = require("moment");
const addtask = async (req, res) => {
  const { logid, logip } = req.query;
  const {
    user_id,
    task_title,
    task_type,
    start_time,
    time_in,
    description,
    project,
    status,
    priority,
    department_id,
  } = req.body;

  const filePath = req.file ? `uploads/dailytasks/${req.file.filename}` : null;

  const today = new Date();
  const todayString = today.toISOString().split("T")[0];

  if (
    !user_id ||
    !task_title ||
    !task_type ||
    !status ||
    !priority ||
    !department_id
  ) {
    return res.status(400).json({
      message: "Missing required fields. Please fill all mandatory inputs.",
    });
  }

  // const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
  // if (!timeRegex.test(start_time)) {
  //   return res.status(400).json({
  //     message: "Invalid time format. Use HH:mm (24-hour) format.",
  //   });
  // }

  if (task_title.length < 3 || task_title.length > 100) {
    return res.status(400).json({
      message: "Task title must be between 3 and 100 characters.",
    });
  }

  if (description && description.length > 500) {
    return res.status(400).json({
      message: "Description should not exceed 500 characters.",
    });
  }
  try {
    const result = await db.DailyTask.create({
      user_id,
      date: todayString,
      task_title,
      task_type,
      start_time,
      time_in,
      description,
      project,
      status,
      priority,
      department_id,
      attachments: filePath,
    });

    await logger(logid, logip, "Add Task", "Add Task Succefully", result);

    res.status(201).json({ message: "Task added successfully", result });
  } catch (error) {
    console.error("Error adding task:", error);
    await logger(logid, logip, "/Add Task", "Add Task Failed", error);
    res.status(500).json({
      message: "An error occurred while adding the task.",
      error: error.message,
    });
  }
};

const getAllTask = async (req, res) => {
  const id = req.params.id;
  const {
    page = 1,
    limit = 10,
    search = "",
    sortOrder = "desc",
    startDate,
    endDate,
  } = req.query;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 10), 100);
  const offset = (parsedPage - 1) * parsedLimit;

  try {
    const searchTerm = req.query.search || "";
    const sanitizedSearch = searchTerm.replace(/[%_]/g, "\\$&");

    const filters = [];

    if (startDate && endDate) {
      filters.push({
        date: {
          [Op.between]: [new Date(startDate), new Date(endDate)],
        },
      });
    }

    if (sanitizedSearch) {
      filters.push({
        [Op.or]: [
          { task_title: { [Op.like]: `%${sanitizedSearch}%` } },
          { task_type: { [Op.like]: `%${sanitizedSearch}%` } },
        ],
      });
    }

    // 🔹 First query: Paginated data
    const { count, rows } = await db.DailyTask.findAndCountAll({
      where: { [Op.and]: filters, user_id: id },
      include: [
        {
          model: db.departments,
          attributes: ["department_name"],
        },
      ],
      order: [["id", sortOrder]],
      limit: parsedLimit,
      offset: offset,
    });

    // 🔹 Second query: All matching results for total time (no pagination)
    const allTasksForUser = await db.DailyTask.findAll({
      where: { [Op.and]: filters, user_id: id },
    });

    const timeToMinutes = (timeStr) => {
      if (!timeStr) return 0;
      const [h, m] = timeStr.split(":").map(Number);
      return h * 60 + m;
    };

    let totalMinutes = 0;
    allTasksForUser.forEach((task) => {
      const start = timeToMinutes(task.start_time);
      const timeIn = timeToMinutes(task.time_in);
      const diff = timeIn - start;
      if (diff > 0) totalMinutes += diff;
    });

    const totalHours = Math.floor(totalMinutes / 60).toString().padStart(2, "0");
    const remainingMinutes = (totalMinutes % 60).toString().padStart(2, "0");
    const totalTaskTime = `${totalHours}:${remainingMinutes}`;

    res.json({
      total: count,
      result: rows,
      totalPages: Math.ceil(count / parsedLimit),
      currentPage: parsedPage,
      totalTaskTime,
    });
  } catch (error) {
    console.error("Error fetching dailytask:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

const deletetask = async (req, res) => {
  const id = req.params.id;
  const logid = req.query.logid;
  const logip = req.query.logip;

  const now = new Date();
  const todayDate = now.toISOString().split("T")[0];
  const currentTime = now.getHours() + now.getMinutes() / 60;

  try {
    const task = await db.DailyTask.findOne({
      where: { id },
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    // Check if task_date is today
    const taskDate = new Date(task.date).toISOString().split("T")[0];

    if (taskDate !== todayDate) {
      return res.status(403).json({
        message: "You can only delete today's task.",
      });
    }

    // Check if current time is before 8 PM
    if (currentTime >= 20) {
      return res.status(403).json({
        message: "Task can only be deleted before 8:00 PM.",
      });
    }

    const result = await db.DailyTask.destroy({
      where: { id },
    });

    if (result === 0) {
      return res.status(404).json({ message: "Task not found" });
    }

    // Log the delete
    await db.logs.create({
      user_id: logid,
      api: `Delete Task/${id}`,
      message: "Success",
      data: JSON.stringify({ task_id: id }),
      ip: logip,
      date: todayDate,
      time: now.toTimeString().split(" ")[0],
    });

    res.status(200).json({ message: "Task deleted successfully." });
  } catch (error) {
    console.error("Error deleting task:", error);
    await db.logs.create({
      user_id: logid,
      api: `Delete Task/${id}`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: todayDate,
      time: now.toTimeString().split(" ")[0],
    });
    res.status(500).json({ message: "Server error" });
  }
};

const getTaskById = async (req, res) => {
  const { id } = req.params;
  const now = new Date();
  const today = now.toISOString().split("T")[0];
  const currentTime = now.getHours() + now.getMinutes() / 60;

  try {
    const task = await db.DailyTask.findOne({ where: { id } });
    if (!task) return res.status(404).json({ message: "Task not found" });

    const taskDate = new Date(task.date).toISOString().split("T")[0];
    if (taskDate !== today)
      return res
        .status(403)
        .json({ message: "You can only edit today's task." });
    if (currentTime >= 20)
      return res
        .status(403)
        .json({ message: "Task can only be edited before 8:00 PM." });

    return res.status(200).json({ success: true, data: task });
  } catch (err) {
    console.error("Error fetching task:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const edittask = async (req, res) => {
  const { id } = req.params;
  const logid = req.query.logid;
  const logip = req.query.logip;

  if (!logid || !logip) {
    return res.status(400).json({
      success: false,
      message: "Missing user ID or IP address in query",
    });
  }

  const now = new Date();
  const dateStr = now.toISOString().split("T")[0];
  const timeStr = now.toTimeString().split(" ")[0];
  const filePath = req.file
    ? `uploads/${req.body.module}/${req.file.filename}`
    : null;

  const {
    task_title,
    task_type,
    start_time,
    time_in,
    status,
    priority,
    description,
    project,
    department_id,
  } = req.body;
  // if (!task_title || !task_type || !start_time || !time_in || !status || !priority) {
  //     return res.status(400).json({ success: false, message: "Missing required fields" });
  // }

  try {
    const task = await db.DailyTask.findOne({ where: { id } });
    // console.log(task);
    if (!task)
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });

    const value = await db.DailyTask.update(
      {
        task_title,
        task_type,
        start_time,
        time_in,
        description,
        project,
        status,
        priority,
        department_id,
        ...(filePath && { attachments: filePath }),
      },
      { where: { id } }
    );
    // const value = await db.DailyTask.update({
    //     task_title, task_type, start_time, time_in, status, priority, description, project,
    //     ...(filePath && { attachments: filePath }),
    // }, { where: { id } });

    await db.logs.create({
      user_id: logid,
      ip: logip,
      api: `Edit Task/${id}`,
      message: "Success",
      data: JSON.stringify({ id, task_title }),
      date: dateStr,
      time: timeStr,
    });

    return res.status(200).json({
      success: true,
      message: "Successfully updated Task",
    });
  } catch (error) {
    console.error("Error updating Task:", error);
    try {
      await db.logs.create({
        user_id: logid,
        ip: logip,
        api: `Edit Task/${id}`,
        message: "Failed",
        data: JSON.stringify({ error: error.message }),
        date: dateStr,
        time: timeStr,
      });
    } catch (logError) {
      console.error("Log failed:", logError);
    }
    return res
      .status(500)
      .json({ success: false, message: "Error updating Task" });
  }
};

const downloaddailytaskcsv = async (req, res) => {
  const logid = req.query.logid;
  const logip = req.query.logip;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    const results = await db.DailyTask.findAll({
      include: [
        {
          model: db.departments,
          attributes: ["department_name"],
        },
      ],
    });

    const transformedResults = results.map((item) => ({
      date: item.date,
      task_title: item.task_title,
      task_type: item.task_type,
      start_time: item.start_time,
      time_in: item.time_in,
      department: item.department ? item.department.department_name : "N/A",
      status: item.status,
      priority: item.priority,
      project: item.project ? item.project : "N/A",
      description: item.description ? item.description : "N/A",
      attachment: item.attachments ? item.attachments : "N/A",
    }));

    const csv = new Parser().parse(transformedResults);

    res.header("Content-Type", "text/csv");
    res.attachment("Daily_task.csv");
    res.send(csv);

    await db.logs.create({
      user_id: logid,
      api: `Download Daily Task List`,
      message: "Success",
      data: JSON.stringify({ downloaded_records: transformedResults.length }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  } catch (error) {
    console.error(error);

    await db.logs.create({
      user_id: logid,
      api: `Download Daily Task List`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(500).send("Error querying the database");
  }
};

// Managere Role task Status

const showTableTaskManager = async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search = "",
    sortOrder = "desc",
    startDate,
    endDate,
    department_id,
  } = req.query;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 10), 100);
  const offset = (parsedPage - 1) * parsedLimit;

  try {
    const filters = [];

    // 🔹 Date range filter
    if (startDate && endDate) {
      filters.push({
        date: {
          [Op.between]: [new Date(startDate), new Date(endDate)],
        },
      });
    }

    // 🔹 Smart search filter
    if (search) {
      const sanitizedSearch = search.replace(/[%_]/g, "\\$&");
      const searchParts = sanitizedSearch.replace(/[()]/g, "").split(/\s+/).filter(Boolean);

      if (searchParts.length > 0) {
        const nameConditions = searchParts.map(part => ({
          [Op.or]: [
            { "$userDetails.first_name$": { [Op.like]: `%${part}%` } },
            { "$userDetails.middle_name$": { [Op.like]: `%${part}%` } },
            { "$userDetails.last_name$": { [Op.like]: `%${part}%` } },
            { "$userDetails.emp_id$": { [Op.like]: `%${part}%` } },
            { task_title: { [Op.like]: `%${part}%` } },
            { task_type: { [Op.like]: `%${part}%` } },
          ],
        }));

        filters.push({
          [Op.and]: nameConditions
        });
      }
    }

    // 🔹 Department filter
    if (department_id) {
      filters.push({ department_id: department_id });
    }

    // 🔹 Paginated results
    const { count, rows } = await db.DailyTask.findAndCountAll({
      where: { [Op.and]: filters },
      include: [
        {
          model: db.departments,
          attributes: ["department_name"],
        },
        {
          model: db.users,
          as: "userDetails",
          attributes: [
            "id",
            "first_name",
            "middle_name",
            "last_name",
            "email",
            "emp_id",
          ],
          where: { role: { [Op.in]: [3, 4] } },
          required: true,
        },
      ],
      order: [["id", sortOrder]],
      limit: parsedLimit,
      offset: offset,
    });

    // 🔹 Fetch all matching tasks for total time
    const allTasksForDateRange = await db.DailyTask.findAll({
      where: { [Op.and]: filters },
      include: [
        {
          model: db.users,
          as: "userDetails",
          attributes: [],
          where: { role: { [Op.in]: [3, 4] } },
          required: true,
        },
      ],
    });

    // Convert "HH:mm" → minutes
    const timeToMinutes = (timeStr) => {
      if (!timeStr) return 0;
      const [h, m] = timeStr.split(":").map(Number);
      return h * 60 + m;
    };

    // Calculate total minutes
    let totalMinutes = 0;
    allTasksForDateRange.forEach((task) => {
      const start = timeToMinutes(task.start_time);
      const timeIn = timeToMinutes(task.time_in);
      const diff = timeIn - start;
      if (diff > 0) totalMinutes += diff;
    });

    // Format as HH:mm
    const totalHours = Math.floor(totalMinutes / 60).toString().padStart(2, "0");
    const remainingMinutes = (totalMinutes % 60).toString().padStart(2, "0");
    const totalTaskTime = `${totalHours}:${remainingMinutes}`;

    res.json({
      total: count,
      result: rows,
      totalPages: Math.ceil(count / parsedLimit),
      currentPage: parsedPage,
      totalTaskTime,
    });
  } catch (error) {
    console.error("Error fetching DailyTask:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};



//Admin Role Task Status
const showTableTaskAdmin = async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search = "",
    sortOrder = "desc",
    startDate,
    endDate,
    department_id,
  } = req.query;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 10), 100);
  const offset = (parsedPage - 1) * parsedLimit;

  try {
    const filters = [];

    // 🔹 Date range filter
    if (startDate && endDate) {
      filters.push({
        date: {
          [Op.between]: [new Date(startDate), new Date(endDate)],
        },
      });
    }

    // 🔹 Search filter (handles "ankit kumar (Emp2)" case)
    if (search) {
      const sanitizedSearch = search.replace(/[%_]/g, "\\$&"); // escape % _
      const searchParts = sanitizedSearch.replace(/[()]/g, "").split(/\s+/).filter(Boolean);

      if (searchParts.length > 0) {
        const nameConditions = searchParts.map(part => ({
          [Op.or]: [
            { "$userDetails.first_name$": { [Op.like]: `%${part}%` } },
            { "$userDetails.middle_name$": { [Op.like]: `%${part}%` } },
            { "$userDetails.last_name$": { [Op.like]: `%${part}%` } },
            { "$userDetails.emp_id$": { [Op.like]: `%${part}%` } },
            { task_title: { [Op.like]: `%${part}%` } },
            { task_type: { [Op.like]: `%${part}%` } },
          ],
        }));

        // Ensure all parts match somewhere (AND logic)
        filters.push({
          [Op.and]: nameConditions
        });
      }
    }

    // 🔹 Department filter
    if (department_id) {
      filters.push({ department_id: department_id });
    }

    // 🔹 Paginated result
    const { count, rows } = await db.DailyTask.findAndCountAll({
      where: { [Op.and]: filters },
      include: [
        {
          model: db.departments,
          attributes: ["department_name"],
        },
        {
          model: db.users,
          as: "userDetails",
          attributes: [
            "id",
            "first_name",
            "middle_name",
            "last_name",
            "email",
            "emp_id",
          ],
          where: { role: { [Op.in]: [2, 3, 4, 5] } },
          required: true,
        },
      ],
      order: [["id", sortOrder]],
      limit: parsedLimit,
      offset: offset,
    });

    // 🔹 Fetch all for total time calculation
    const allTasksForDateRange = await db.DailyTask.findAll({
      where: { [Op.and]: filters },
      include: [
        {
          model: db.users,
          as: "userDetails",
          attributes: [],
          where: { role: { [Op.in]: [2, 3, 4, 5] } },
          required: true,
        },
      ],
    });

    // Convert "HH:mm" → minutes
    const timeToMinutes = (timeStr) => {
      if (!timeStr) return 0;
      const [h, m] = timeStr.split(":").map(Number);
      return h * 60 + m;
    };

    // Calculate total minutes
    let totalMinutes = 0;
    allTasksForDateRange.forEach((task) => {
      const start = timeToMinutes(task.start_time);
      const timeIn = timeToMinutes(task.time_in);
      const diff = timeIn - start;
      if (diff > 0) totalMinutes += diff;
    });

    // Format total time as HH:mm
    const totalHours = Math.floor(totalMinutes / 60).toString().padStart(2, "0");
    const remainingMinutes = (totalMinutes % 60).toString().padStart(2, "0");
    const totalTaskTime = `${totalHours}:${remainingMinutes}`;

    res.json({
      total: count,
      result: rows,
      totalPages: Math.ceil(count / parsedLimit),
      currentPage: parsedPage,
      totalTaskTime,
    });
  } catch (error) {
    console.error("Error fetching DailyTask:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};


//Hr Role Task Status
const showTableTaskHr = async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search = "",
    sortOrder = "desc",
    startDate,
    endDate,
    department_id,
  } = req.query;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 10), 100);
  const offset = (parsedPage - 1) * parsedLimit;

  try {
    const filters = [];

    // 🔹 Date range filter
    if (startDate && endDate) {
      filters.push({
        date: {
          [Op.between]: [new Date(startDate), new Date(endDate)],
        },
      });
    }

    // 🔹 Smart search filter
    if (search) {
      const sanitizedSearch = search.replace(/[%_]/g, "\\$&");
      const searchParts = sanitizedSearch.replace(/[()]/g, "").split(/\s+/).filter(Boolean);

      if (searchParts.length > 0) {
        const nameConditions = searchParts.map(part => ({
          [Op.or]: [
            { "$userDetails.first_name$": { [Op.like]: `%${part}%` } },
            { "$userDetails.middle_name$": { [Op.like]: `%${part}%` } },
            { "$userDetails.last_name$": { [Op.like]: `%${part}%` } },
            { "$userDetails.emp_id$": { [Op.like]: `%${part}%` } },
            { task_title: { [Op.like]: `%${part}%` } },
            { task_type: { [Op.like]: `%${part}%` } },
          ],
        }));

        filters.push({
          [Op.and]: nameConditions
        });
      }
    }

    // 🔹 Department filter
    if (department_id) {
      filters.push({ department_id: department_id });
    }

    // 🔹 First query: Paginated results
    const { count, rows } = await db.DailyTask.findAndCountAll({
      where: { [Op.and]: filters },
      include: [
        {
          model: db.departments,
          attributes: ["department_name"],
        },
        {
          model: db.users,
          as: "userDetails",
          attributes: [
            "id",
            "first_name",
            "middle_name",
            "last_name",
            "email",
            "emp_id",
          ],
          where: { role: { [Op.in]: [3, 4, 5] } },
          required: true,
        },
      ],
      order: [["id", sortOrder]],
      limit: parsedLimit,
      offset: offset,
    });

    // 🔹 Second query: All matching results (for total task time)
    const allTasksForDateRange = await db.DailyTask.findAll({
      where: { [Op.and]: filters },
      include: [
        {
          model: db.users,
          as: "userDetails",
          attributes: [],
          where: { role: { [Op.in]: [3, 4, 5] } },
          required: true,
        },
      ],
    });

    // Helper to convert HH:mm to minutes
    const timeToMinutes = (timeStr) => {
      if (!timeStr) return 0;
      const [h, m] = timeStr.split(":").map(Number);
      return h * 60 + m;
    };

    // Calculate total minutes
    let totalMinutes = 0;
    allTasksForDateRange.forEach((task) => {
      const start = timeToMinutes(task.start_time);
      const timeIn = timeToMinutes(task.time_in);
      const diff = timeIn - start;
      if (diff > 0) totalMinutes += diff;
    });

    // Format total as HH:mm
    const totalHours = Math.floor(totalMinutes / 60).toString().padStart(2, "0");
    const remainingMinutes = (totalMinutes % 60).toString().padStart(2, "0");
    const totalTaskTime = `${totalHours}:${remainingMinutes}`;

    res.json({
      total: count,
      result: rows,
      totalPages: Math.ceil(count / parsedLimit),
      currentPage: parsedPage,
      totalTaskTime,
    });
  } catch (error) {
    console.error("Error fetching DailyTask:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};


// edit admin task
const edittaskAdmin = async (req, res) => {
  const { id } = req.params;

  const { logid, logip } = req.query;

  if (!logid || !logip) {
    return res.status(400).json({
      success: false,
      message: "Missing user ID or IP address in query",
    });
  }

  const now = new Date();
  const dateStr = now.toISOString().split("T")[0];
  const timeStr = now.toTimeString().split(" ")[0];
  const filePath = req.file
    ? `uploads/${req.body.module}/${req.file.filename}`
    : null;

  const {
    task_title,
    date,
    task_type,
    start_time,
    time_in,
    status,
    priority,
    description,
    project,
    department_id,
  } = req.body;
  // if (!task_title || !task_type || !start_time || !time_in || !status || !priority) {
  //     return res.status(400).json({ success: false, message: "Missing required fields" });
  // }

  try {
    const task = await db.DailyTask.findOne({ where: { id } });
    // console.log(task);
    if (!task)
      return res
        .status(404)
        .json({ success: false, message: "Task not found" });

    const value = await db.DailyTask.update(
      {
        task_title,
        task_type,
        date,
        start_time,
        time_in,
        description,
        project,
        status,
        priority,
        department_id,
        ...(filePath && { attachments: filePath }),
      },
      { where: { id } }
    );
    // const value = await db.DailyTask.update({
    //     task_title, task_type, start_time, time_in, status, priority, description, project,
    //     ...(filePath && { attachments: filePath }),
    // }, { where: { id } });

    await db.logs.create({
      user_id: logid,
      ip: logip,
      api: `Edit Task/${id}`,
      message: "Success",
      data: JSON.stringify({ id, task_title }),
      date: dateStr,
      time: timeStr,
    });

    return res.status(200).json({
      success: true,
      message: "Successfully updated Task",
    });
  } catch (error) {
    console.error("Error updating Task:", error);
    try {
      await db.logs.create({
        user_id: logid,
        ip: logip,
        api: `Edit Task/${id}`,
        message: "Failed",
        data: JSON.stringify({ error: error.message }),
        date: dateStr,
        time: timeStr,
      });
    } catch (logError) {
      console.error("Log failed:", logError);
    }
    return res
      .status(500)
      .json({ success: false, message: "Error updating Task" });
  }
};

const getTaskByIdAdmin = async (req, res) => {
  const { id } = req.params;
  const role = req.query.Role;
  const teamLeaderId = req.query.leaderDept;

  console.log(teamLeaderId);

  try {
    let leaderDeptId = null;
    if (role === "TeamLeader") {
      const leader = await db.users.findOne({
        where: { id: teamLeaderId },
        attributes: ["department_id"],
      });

      if (!leader) {
        return res.status(404).json({ message: "Team Leader not found" });
      }

      leaderDeptId = leader.department_id;
    }

    // ✅ 2. Get the DailyTask + user
    const task = await db.DailyTask.findOne({
      where: { id },
      include: [
        {
          model: db.users,
          as: "userDetails",
          attributes: ["id", "role", "department_id"],
        },
      ],
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const userRole = task.userDetails?.role;
    const userDeptId = task.userDetails?.department_id;

    let allowedRoles = [];

    switch (role) {
      case "Admin":
        allowedRoles = [2, 3, 4, 5];
        break;
      case "HR":
        allowedRoles = [3, 4, 5];
        break;
      case "Manager":
        allowedRoles = [3, 4];
        break;
      case "TeamLeader":
        allowedRoles = [3];
        break;
      default:
        return res.status(403).json({ message: "Invalid role" });
    }

    if (!allowedRoles.includes(userRole)) {
      return res
        .status(403)
        .json({ message: "Not authorized to view this task" });
    }

    console.log(leaderDeptId, userDeptId);
    if (role === "TeamLeader" && leaderDeptId !== userDeptId) {
      return res.status(403).json({
        message: "TeamLeader can only view tasks for users in their department",
      });
    }

    return res.status(200).json({ success: true, data: task });
  } catch (err) {
    console.error("Error fetching task:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const deletetaskAdmin = async (req, res) => {
  const id = req.params.id;
  const logid = req.query.logid;
  const logip = req.query.logip;

  const now = new Date();
  const todayDate = now.toISOString().split("T")[0];
  const currentTime = now.getHours() + now.getMinutes() / 60;

  try {
    const task = await db.DailyTask.findOne({
      where: { id },
    });

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const result = await db.DailyTask.destroy({
      where: { id },
    });

    if (result === 0) {
      return res.status(404).json({ message: "Task not found" });
    }

    // Log the delete
    await db.logs.create({
      user_id: logid,
      api: `Delete Task/${id}`,
      message: "Success",
      data: JSON.stringify({ task_id: id }),
      ip: logip,
      date: todayDate,
      time: now.toTimeString().split(" ")[0],
    });

    res.status(200).json({ message: "Task deleted successfully." });
  } catch (error) {
    console.error("Error deleting task:", error);
    await db.logs.create({
      user_id: logid,
      api: `Delete Task/${id}`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: todayDate,
      time: now.toTimeString().split(" ")[0],
    });
    res.status(500).json({ message: "Server error" });
  }
};

//Show data According to the Teamleader
const showTableTaskTeamLeader = async (req, res) => {
  const id = req.params.id;
  const {
    page = 1,
    limit = 10,
    search = "",
    sortOrder = "desc",
    startDate,
    endDate,
  } = req.query;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 10), 100);
  const offset = (parsedPage - 1) * parsedLimit;

  try {
    // ✅ Find Team Leader
    const teamLeader = await db.users.findByPk(id);
    if (!teamLeader) {
      return res.status(404).json({ error: "Team Leader not found" });
    }

    const teamLeaderDeptId = teamLeader.department_id;
    const filters = [];

    // 🔹 Date filter
    if (startDate && endDate) {
      filters.push({
        date: {
          [Op.between]: [new Date(startDate), new Date(endDate)],
        },
      });
    }

    // 🔹 Smart search filter
    if (search) {
      const sanitizedSearch = search.replace(/[%_]/g, "\\$&");
      const searchParts = sanitizedSearch.replace(/[()]/g, "").split(/\s+/).filter(Boolean);

      if (searchParts.length > 0) {
        const nameConditions = searchParts.map(part => ({
          [Op.or]: [
            { "$userDetails.first_name$": { [Op.like]: `%${part}%` } },
            { "$userDetails.middle_name$": { [Op.like]: `%${part}%` } },
            { "$userDetails.last_name$": { [Op.like]: `%${part}%` } },
            { "$userDetails.emp_id$": { [Op.like]: `%${part}%` } },
            { task_title: { [Op.like]: `%${part}%` } },
            { task_type: { [Op.like]: `%${part}%` } },
          ],
        }));

        filters.push({
          [Op.and]: nameConditions
        });
      }
    }

    // 🔹 First query: Paginated data
    const { count, rows } = await db.DailyTask.findAndCountAll({
      where: { [Op.and]: filters },
      include: [
        {
          model: db.departments,
          attributes: ["department_name"],
        },
        {
          model: db.users,
          as: "userDetails",
          attributes: [
            "id",
            "first_name",
            "middle_name",
            "last_name",
            "email",
            "emp_id",
            "department_id",
          ],
          where: {
            role: { [Op.in]: [3] }, // User role
            department_id: teamLeaderDeptId, // ✅ Filter department
          },
          required: true,
        },
      ],
      order: [["id", sortOrder]],
      limit: parsedLimit,
      offset: offset,
    });

    // 🔹 Second query: All matching results for total time
    const allTasksForDateRange = await db.DailyTask.findAll({
      where: { [Op.and]: filters },
      include: [
        {
          model: db.users,
          as: "userDetails",
          attributes: [],
          where: {
            role: { [Op.in]: [3] },
            department_id: teamLeaderDeptId,
          },
          required: true,
        },
      ],
    });

    // Convert HH:mm to total minutes
    const timeToMinutes = (timeStr) => {
      if (!timeStr) return 0;
      const [h, m] = timeStr.split(":").map(Number);
      return h * 60 + m;
    };

    // Calculate total minutes
    let totalMinutes = 0;
    allTasksForDateRange.forEach((task) => {
      const start = timeToMinutes(task.start_time);
      const timeIn = timeToMinutes(task.time_in);
      const diff = timeIn - start;
      if (diff > 0) totalMinutes += diff;
    });

    // Format total time as HH:mm
    const totalHours = Math.floor(totalMinutes / 60).toString().padStart(2, "0");
    const remainingMinutes = (totalMinutes % 60).toString().padStart(2, "0");
    const totalTaskTime = `${totalHours}:${remainingMinutes}`;

    res.json({
      total: count,
      result: rows,
      totalPages: Math.ceil(count / parsedLimit),
      currentPage: parsedPage,
      totalTaskTime,
    });
  } catch (error) {
    console.error("Error fetching DailyTask:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};


// Download Admin download role  Hr Manager TeamLeader Employee
const Admindownloaddailytaskcsv = async (req, res) => {
  const logid = req.query.logid;
  const logip = req.query.logip;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    const results = await db.DailyTask.findAll({
      include: [
        {
          model: db.departments,
          attributes: ["department_name"],
        },
        {
          model: db.users,
          as: "userDetails",
          attributes: [
            "id",
            "first_name",
            "middle_name",
            "last_name",
            "email",
            "emp_id",
          ],
        },
      ],
    });

    const transformedResults = results.map((item) => ({
      date: item.date,
      task_title: item.task_title,
      task_type: item.task_type,
      start_time: item.start_time,
      time_in: item.time_in,
      department: item.department ? item.department.department_name : "N/A",
      status: item.status,
      priority: item.priority,
      project: item.project ? item.project : "N/A",
      description: item.description ? item.description : "N/A",
      attachment: item.attachments ? item.attachments : "N/A",
    }));

    const csv = new Parser().parse(transformedResults);

    res.header("Content-Type", "text/csv");
    res.attachment("Daily_task.csv");
    res.send(csv);

    await db.logs.create({
      user_id: logid,
      api: `Download Daily Task List`,
      message: "Success",
      data: JSON.stringify({ downloaded_records: transformedResults.length }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  } catch (error) {
    console.error(error);

    await db.logs.create({
      user_id: logid,
      api: `Download Daily Task List`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(500).send("Error querying the database");
  }
};

//Donwload Hr downlaod role manager Teamleader Employee

const Hrdownloaddailytaskcsv = async (req, res) => {
  const logid = req.query.logid;
  const logip = req.query.logip;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    const results = await db.DailyTask.findAll({
      include: [
        {
          model: db.departments,
          attributes: ["department_name"],
        },
        {
          model: db.users,
          as: "userDetails",
          attributes: [
            "id",
            "first_name",
            "middle_name",
            "last_name",
            "email",
            "emp_id",
          ],
          where: {
            role: {
              [Op.in]: [3, 4, 5],
            },
          },
          required: true,
        },
      ],
    });

    const transformedResults = results.map((item) => ({
      date: item.date,
      task_title: item.task_title,
      task_type: item.task_type,
      start_time: item.start_time,
      time_in: item.time_in,
      department: item.department ? item.department.department_name : "N/A",
      status: item.status,
      priority: item.priority,
      project: item.project ? item.project : "N/A",
      description: item.description ? item.description : "N/A",
      attachment: item.attachments ? item.attachments : "N/A",
    }));

    const csv = new Parser().parse(transformedResults);

    res.header("Content-Type", "text/csv");
    res.attachment("Daily_task.csv");
    res.send(csv);

    await db.logs.create({
      user_id: logid,
      api: `Download Daily Task List`,
      message: "Success",
      data: JSON.stringify({ downloaded_records: transformedResults.length }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  } catch (error) {
    console.error(error);

    await db.logs.create({
      user_id: logid,
      api: `Download Daily Task List`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(500).send("Error querying the database");
  }
};

//Donwload Manger Download Role Teamleader Employee
const Managerdownloaddailytaskcsv = async (req, res) => {
  const logid = req.query.logid;
  const logip = req.query.logip;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    const results = await db.DailyTask.findAll({
      include: [
        {
          model: db.departments,
          attributes: ["department_name"],
        },
        {
          model: db.users,
          as: "userDetails",
          attributes: [
            "id",
            "first_name",
            "middle_name",
            "last_name",
            "email",
            "emp_id",
          ],
          where: {
            role: {
              [Op.in]: [3, 4],
            },
          },
          required: true,
        },
      ],
    });

    const transformedResults = results.map((item) => ({
      date: item.date,
      task_title: item.task_title,
      task_type: item.task_type,
      start_time: item.start_time,
      time_in: item.time_in,
      department: item.department ? item.department.department_name : "N/A",
      status: item.status,
      priority: item.priority,
      project: item.project ? item.project : "N/A",
      description: item.description ? item.description : "N/A",
      attachment: item.attachments ? item.attachments : "N/A",
    }));

    const csv = new Parser().parse(transformedResults);

    res.header("Content-Type", "text/csv");
    res.attachment("Daily_task.csv");
    res.send(csv);

    await db.logs.create({
      user_id: logid,
      api: `Download Daily Task List`,
      message: "Success",
      data: JSON.stringify({ downloaded_records: transformedResults.length }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  } catch (error) {
    console.error(error);

    await db.logs.create({
      user_id: logid,
      api: `Download Daily Task List`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(500).send("Error querying the database");
  }
};

//DownLoad Teamleader

const TeamLeaderdownloaddailytaskcsv = async (req, res) => {
  const logid = req.query.logid;
  const logip = req.query.logip;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    // Step 1: Get department_id of the user
    const user = await db.users.findOne({
      where: { id: logid },
      attributes: ["department_id"],
    });

    if (!user) {
      return res.status(404).send("User not found");
    }

    const userDepartmentId = user.department_id;

    // Step 2: Fetch only tasks for that department
    const results = await db.DailyTask.findAll({
      where: {
        department_id: userDepartmentId,
      },
      include: [
        {
          model: db.departments,
          attributes: ["department_name"],
        },
        {
          model: db.users,
          as: "userDetails",
          attributes: [
            "id",
            "first_name",
            "middle_name",
            "last_name",
            "email",
            "emp_id",
          ],
          where: {
            role: {
              [Op.in]: [3],
            },
          },
          required: true,
        },
      ],
    });

    const transformedResults = results.map((item) => ({
      date: item.date,
      task_title: item.task_title,
      task_type: item.task_type,
      start_time: item.start_time,
      time_in: item.time_in,
      department: item.department ? item.department.department_name : "N/A",
      status: item.status,
      priority: item.priority,
      project: item.project ? item.project : "N/A",
      description: item.description ? item.description : "N/A",
      attachment: item.attachments ? item.attachments : "N/A",
    }));

    const csv = new Parser().parse(transformedResults);

    res.header("Content-Type", "text/csv");
    res.attachment("Daily_task.csv");
    res.send(csv);

    await db.logs.create({
      user_id: logid,
      api: `Download Daily Task List`,
      message: "Success",
      data: JSON.stringify({ downloaded_records: transformedResults.length }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  } catch (error) {
    console.error(error);

    await db.logs.create({
      user_id: logid,
      api: `Download Daily Task List`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(500).send("Error querying the database");
  }
};

const taskComplete = async (req, res) => {
  const { id } = req.params;
  try {
    const task = await db.DailyTask.findOne({ where: { id } });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    // Get current time in HH:mm format using moment
    const currentTime = moment().format("HH:mm");

    await db.DailyTask.update(
      {
        status: "done",
        time_in: currentTime,
      },
      { where: { id } }
    );

    return res.status(200).json({
      success: true,
      message: "Task marked as completed successfully",
    });
  } catch (error) {
    console.error("Error marking task as completed:", error);
    res.status(500).json({
      success: false,
      message: "Error marking task as completed",
    });
  }
};
module.exports = {
  addtask,
  getAllTask,
  deletetask,
  getTaskById,
  edittask,
  downloaddailytaskcsv,
  showTableTaskManager,
  showTableTaskAdmin,
  showTableTaskHr,
  edittaskAdmin,
  getTaskByIdAdmin,
  deletetaskAdmin,
  showTableTaskTeamLeader,
  taskComplete,
};
