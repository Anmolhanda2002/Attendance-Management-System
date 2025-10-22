const db = require("../Connection");
const { Op } = require("sequelize");

const getexpensetype = async (req, res) => {
  try {
    const { search, page = 1, limit = 10, setOrder = "desc" } = req.query;

    let whereClause = {};
    const offset = (page - 1) * limit;

    if (search) {
      whereClause[Op.or] = [
        { id: { [Op.like]: `%${search}%` } },
        { expense_type: { [Op.like]: `%${search}%` } },
      ];
    }

    const { rows, count } = await db.ExpenseType.findAndCountAll({
      where: whereClause,
      attributes: ["id", "expense_type"],
      limit: parseInt(limit),
      offset,
      order: [["id", setOrder]],
    });

    const categoryArray = rows.map((item) => ({
      id: item.id,
      expense_type: item.expense_type,
    }));

    const totalPages = Math.ceil(count / limit);

    return res.status(200).json({
      data: categoryArray,
      pagination: {
        totalItems: count,
        totalPages: totalPages,
        currentPage: parseInt(page),
        pageSize: parseInt(limit),
      },
    });
  } catch (error) {
    console.error("Error fetching inventory categories:", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while fetching inventory category data",
    });
  }
};
const insertexpensetype = async (req, res) => {
  const { expense_type } = req.body;
  const { logip, logid } = req.body; // Default values
  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    // Check if the category name already exists
    const isExist = await db.ExpenseType.findOne({
      where: { expense_type },
    });

    if (isExist) {
      return res.status(400).json({
        status: false,
        message: "This Expense Type already exists",
      });
    }

    // Insert the new category into the database
    const response = await db.ExpenseType.create({
      expense_type,
    });

    // Log success
    await db.logs.create({
      user_id: logid,
      api: "Insert Expense Type Category",
      message: "Success",
      data: JSON.stringify(expense_type),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(201).json({
      status: true,
      response,
      message: "Successfully created",
    });
  } catch (error) {
    console.error("Error inserting category:", error);

    // Log failure (use fallback data if `response` is undefined)
    try {
      await db.logs.create({
        user_id: logid,
        api: "Insert Expense Type Category",
        message: "Failed",
        data: JSON.stringify(error.message || "Error occurred"),
        ip: logip,
        date: dateString,
        time: timeString,
      });
    } catch (logError) {
      console.error("Error logging failure:", logError);
    }

    return res.status(500).json({
      status: false,
      message: "Internal Server Error",
    });
  }
};
const DeleteExpenseTypeData = async (req, res) => {
  const { id } = req.params;
  const { logip, logid } = req.query;
  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    if (!id) {
      return res.status(400).json({
        status: false,
        message: "Please provide a valid ID",
      });
    }

    const category = await db.ExpenseType.findOne({ where: { id } });
    if (!category) {
      return res.status(404).json({
        status: false,
        message: "Expense Type not found",
      });
    }
    console.log(category);

    const expenseItems = await db.Expense.findAll({
      where: { expense_type_id: id },
    });

    console.log("expenseItems", expenseItems);
    if (expenseItems.length > 0) {
      return res.status(400).json({
        status: false,
        message: "This Expense Type is in use and cannot be deleted.",
      });
    }

    const deletedata = await db.ExpenseType.destroy({ where: { id } });
    console.log("deletedata", deletedata);
    await db.logs.create({
      user_id: logid,
      api: "Delete Expense Type Category",
      message: "Success",
      data: JSON.stringify({ deletedId: id }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(200).json({
      status: true,
      message: "Successfully deleted Expense Type",
    });
  } catch (error) {
    console.error("Error deleting Expense Type:", error);

    // Log the error
    try {
      await db.logs.create({
        user_id: logid,
        api: "Delete Expense Type",
        message: "Failed",
        data: JSON.stringify({ error: error.message || "Error occurred" }),
        ip: logip,
        date: dateString,
        time: timeString,
      });
    } catch (logError) {
      console.error("Error logging failure:", logError);
    }

    return res.status(500).json({
      status: false,
      message: "Internal Server Error",
    });
  }
};

const EditExpenseTypeData = async (req, res) => {
  const { expense_type } = req.body;
  const { id } = req.params;
  const { logip, logid } = req.body; // Default log values
  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    // Validate request parameters
    if (!id || !expense_type) {
      return res.status(400).json({
        status: false,
        message: "ID and Expense Type are required",
      });
    }

    // Check if a category with the same name exists (excluding the current category)
    const isExist = await db.ExpenseType.findOne({
      where: {
        expense_type,
        id: { [db.Sequelize.Op.ne]: id }, // Exclude the current category ID
      },
    });

    if (isExist) {
      return res.status(403).json({
        status: false,
        message: "This name already exists",
      });
    }

    // Check if the category to update exists
    const category = await db.ExpenseType.findByPk(id);
    if (!category) {
      return res.status(404).json({
        status: false,
        message: "Expense Type not found",
      });
    }

    // Update the category
    const response = await db.ExpenseType.update(
      { expense_type },
      { where: { id }, returning: true }
    );

    // Log the successful update
    await db.logs.create({
      user_id: logid,
      api: "Edit Expense Type",
      message: "Success",
      data: JSON.stringify({ updatedId: id, updatedName: expense_type }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(200).json({
      status: true,
      message: "Successfully updated Expense Type",
    });
  } catch (error) {
    console.error("Error updating Expense Type:", error);

    // Log the error
    try {
      await db.logs.create({
        user_id: logid,
        api: "Edit Expense Type",
        message: "Failed",
        data: JSON.stringify({ error: error.message || "Unknown error" }),
        ip: logip,
        date: dateString,
        time: timeString,
      });
    } catch (logError) {
      console.error("Error logging failure:", logError);
    }

    return res.status(500).json({
      status: false,
      message: "Internal Server Error",
    });
  }
};

module.exports = {
  getexpensetype,
  insertexpensetype,
  DeleteExpenseTypeData,
  EditExpenseTypeData,
};
