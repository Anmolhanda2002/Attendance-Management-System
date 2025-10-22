const { Op } = require("sequelize");
const db = require("../Connection");
const { Parser } = require("json2csv");

const getexpenses = async (req, res) => {
    const { page = 1, limit = 10, search = "", sortOrder = "desc", startDate, endDate } = req.query;

    const parsedPage = Math.max(1, parseInt(page, 10) || 1);
    const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 10), 100);
    const offset = (parsedPage - 1) * parsedLimit;


    try {
        const searchTerm = req.query.search || '';
        const sanitizedSearch = searchTerm.replace(/[%_]/g, "\\$&");

        const filters = [];

        if (startDate && endDate) {
            filters.push({
                date: {
                    [Op.between]: [new Date(startDate), new Date(endDate)],
                },
            });
        }
        filters.push({
            [Op.or]: [
                db.Sequelize.where(
                    db.Sequelize.cast(db.Sequelize.col("expenses.amount"), "CHAR"),
                    {
                        [Op.like]: `%${sanitizedSearch}%`,
                    }
                ),
                {
                    "$expense_type.expense_type$": {
                        [Op.like]: `%${sanitizedSearch}%`,
                    },
                },
            ],
        });

        const { count, rows } = await db.Expense.findAndCountAll({
            where: {
                [Op.and]: filters,
            },
            include: [
                {
                    model: db.departments,
                    attributes: ["department_name"],
                },
                {
                    model: db.ExpenseType,
                    as: "expense_type",
                    attributes: ["expense_type"],
                }
            ],
            order: [["expense_id", sortOrder]],
            limit: parsedLimit,
            offset: offset,
        });

        res.json({
            total: count,
            result: rows,
            totalPages: Math.ceil(count / limit),
            currentPage: parseInt(page),
        });
        // try {
        //     const [result] = await db.sequelize.query(`
        //     SELECT expenses.*, departments.department_name 
        //     FROM expenses 
        //     LEFT JOIN departments ON expenses.department_id = departments.id
        // `);

        //     res.status(200).json(result);
    } catch (error) {
        console.error("Error fetching expenses:", error);
        res.status(500).json({ error: "Internal server error" });
    }
};
const addExpense = async (req, res) => {
    try {
        const {
            date,
            expense_type_id,
            amount,
            payment_method,
            department_id,
            status,
            notes,
            description,
            vendor_name,
            // attachments, // Assuming attachments is handled as a file uploadVE
        } = req.body;

        const filePath = req.file ? `uploads/expenses/${req.file.filename}` : null;
        console.log(filePath);


        const Expense = await db.Expense.create({
            date,
            expense_type_id,
            amount,
            payment_method,
            department_id,
            status,
            notes,
            description,
            attachments: filePath,
            vendor_name
        });

        res.status(201).json({ message: "Expense added", data: Expense });
    } catch (error) {
        console.error("Add Expense Error:", error);
        res.status(500).json({ message: "Internal server error", error });
    }
};
const deleteexpense = async (req, res) => {
    const id = req.params.id;
    //   console.log(id);

    const logid = req.query.logid;
    const logip = req.query.logip;

    const currentDate = new Date();
    const dateString = currentDate.toISOString().split("T")[0];
    const timeString = currentDate.toTimeString().split(" ")[0];

    try {
        const result = await db.Expense.destroy({
            where: { expense_id: id },
        });

        if (result === 0) {
            await db.logs.create({
                user_id: logid,
                api: `Delete Expense/${id}`,
                message: "Failed",
                data: JSON.stringify({ error: "Expense not found" }),
                ip: logip,
                date: dateString,
                time: timeString,
            });
            return res.status(404).json({ message: "Expense not found" });
        }

        await db.logs.create({
            user_id: logid,
            api: `Delete Expense/${id}`,
            message: "Success",
            data: JSON.stringify({ expense_id: id }),
            ip: logip,
            date: dateString,
            time: timeString,
        });

        res.status(200).json({ message: "Expense deleted successfully" });
    } catch (error) {
        console.error("Error deleting Expense:", error);

        if (error.name === "SequelizeForeignKeyConstraintError") {
            await db.logs.create({
                user_id: logid,
                api: `Delete Expense/${id}`,
                message: "Failed",
                data: JSON.stringify({ error: "Foreign key constraint violation" }),
                ip: logip,
                date: dateString,
                time: timeString,
            });
            return res.status(400).json({
                message:
                    "This Expense cannot be deleted because it is associated with other records.",
            });
        }

        await db.logs.create({
            user_id: logid,
            api: `Delete Expense/${id}`,
            message: "Failed",
            data: JSON.stringify({ error: error.message }),
            ip: logip,
            date: dateString,
            time: timeString,
        });

        res.status(500).json({ message: "Server error" });
    }
};

const editExpense = async (req, res) => {
    const { id } = req.params;
    const logid = req.query.logid;
    const logip = req.query.logip;

    const currentDate = new Date();
    const dateString = currentDate.toISOString().split("T")[0];
    const timeString = currentDate.toTimeString().split(" ")[0];
    const filePath = req.file ? `uploads/expenses/${req.file.filename}` : null;
    const {
        date,
        expense_type_id,
        amount,
        payment_method,
        department_id,
        status,
        notes,
        description,
        vendor_name

    } = req.body;
    try {
        const existingExpense = await db.Expense.findOne({
            where: {
                expense_id: id,
            },
            include: [
                {
                    model: db.departments,
                    attributes: ["id", "department_name"],
                },
                {
                    model: db.ExpenseType,
                    attributes: ["id", "expense_type"],
                },
            ]
        });

        // if (existingExpense) {
        //     return res
        //         .status(400)
        //         .json({ success: false, message: "Expense name already exists" });
        // }

        const currentExpense = await db.Expense.findOne({ where: { expense_id: id } });
        if (!currentExpense) {
            return res
                .status(404)
                .json({ success: false, message: "Expense not found" });
        }

        await db.Expense.update(
            {
                date,
                expense_type_id,
                amount,
                payment_method,
                department_id,
                status,
                notes,
                description,
                vendor_name
,                ...(filePath && { attachments: filePath }),
            },
            {
                where: { expense_id: id }
            }
        );
        return res.status(200).json({
            status: true,
            message: "Successfully updated Expense",
        });
    } catch (error) {
        console.error("Error updating Expense:", error);
        await db.logs.create({
            user_id: logid,
            api: `Edit Expense/${id}`,
            message: "Failed",
            data: JSON.stringify({ error: error.message }),
            ip: logip,
            date: dateString,
            time: timeString,
        });
        return res
            .status(500)
            .json({ success: false, message: "Error updating expense" });
    }

};

const getExpenseById = async (req, res) => {
    const { id } = req.params;

    try {
        const expense = await db.Expense.findOne({
            where: { expense_id: id },
            include: [
                {
                    model: db.departments,
                    attributes: ["id", "department_name"],
                },
                {
                    model: db.ExpenseType,
                    attributes: ["id", "expense_type"],
                },
            ],
        });

        if (!expense) {
            return res.status(404).json({ message: "Expense not found" });
        }

        res.status(200).json({ data: expense });
    } catch (error) {
        console.error("Error fetching expense by ID:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};
const expenselistdownload = async (req, res) => {
    const logid = req.query.logid;
    const logip = req.query.logip;

    const currentDate = new Date();
    const dateString = currentDate.toISOString().split("T")[0];
    const timeString = currentDate.toTimeString().split(" ")[0];

    try {
        const results = await db.Expense.findAll({
            include: [
                {
                    model: db.departments,
                    attributes: ["department_name"],
                },
                {
                    model: db.ExpenseType,
                    attributes: ["expense_type"],
                },
            ],
        });

        const transformedResults = results.map((item) => ({
            date: item.date,
            amount: item.amount,
            description: item.description,
            amount: item.amount,
            payment_method: item.payment_method,
            expense_type: item.expense_type ? item.expense_type.expense_type : "N/A",
            department: item.department ? item.department.department_name : "N/A",
            status: item.status,
            note: item.notes,
            attachment: item.attachments,
        }));

        const csv = new Parser().parse(transformedResults);

        res.header("Content-Type", "text/csv");
        res.attachment("Expense_List.csv");
        res.send(csv);

        await db.logs.create({
            user_id: logid,
            api: `Download Expense List`,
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
            api: `Download Expense List`,
            message: "Failed",
            data: JSON.stringify({ error: error.message }),
            ip: logip,
            date: dateString,
            time: timeString,
        });

        res.status(500).send("Error querying the database");
    }
};



module.exports = {
    getexpenses,
    addExpense,
    deleteexpense,
    editExpense,
    getExpenseById,
    expenselistdownload
};
