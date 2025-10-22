const path = require("path");
const multer = require("multer");
const Sequelize = require("sequelize");
const db = require("../Connection");
const { Op } = require("sequelize");
const { Parser } = require("json2csv");
const fs = require("fs");
const bcrypt = require("bcrypt");
const moment = require("moment");
const { generateToken, verifyusertoken } = require("../middleware/token");
const logger = require("../utils/LogsFunction");
const ExcelJS = require("exceljs");
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploads/");
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}${path.extname(file.originalname)}`);
  },
});
const upload = multer({ storage });

const uploadImage = async (req, res) => {
  const { id } = req.params;
  const logid = req.query.logid;
  const logip = req.query.logip;
  const imagePath = req.file?.path;

  if (!id) {
    return res.status(400).json({ message: "User ID is required" });
  }

  if (!imagePath) {
    return res.status(400).json({ message: "No image file uploaded" });
  }

  const currentDate = new Date();

  try {
    const user = await db.users.findOne({ where: { id } });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const previousImagePath = user.image;

    // ✅ Only delete old image if it exists AND is not blank
    if (previousImagePath && previousImagePath.trim() !== "") {
      fs.unlink(previousImagePath, (err) => {
        if (err) {
          console.error("Error deleting previous image:", err);
        }
      });
    }

    const [affectedRows] = await db.users.update(
      { image: imagePath },
      { where: { id } }
    );

    if (affectedRows === 0) {
      return res.status(404).json({ message: "User not found" });
    }

    await db.logs.create({
      user_id: logid,
      api: "Upload Image",
      message: "Success",
      data: JSON.stringify({ imagePath }),
      ip: logip,
      date: currentDate.toISOString().split("T")[0],
      time: currentDate.toTimeString().split(" ")[0],
    });

    res.json({ message: "Image updated successfully", imagePath });
  } catch (error) {
    console.error("Error updating image:", error);

    await db.logs.create({
      user_id: logid,
      api: "Upload Image",
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: currentDate.toISOString().split("T")[0],
      time: currentDate.toTimeString().split(" ")[0],
    });

    res.status(500).json({ message: "Internal server error" });
  }
};

const getImage = async (req, res) => {
  const { id } = req.params;

  try {
    const user = await db.users.findOne({
      attributes: ["image"],
      where: { id },
    });
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (error) {
    console.error("Error fetching image:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const addUser = async (req, res) => {
  const logip = req.query.logip;
  const {
    email,
    first_name,
    last_name,
    street1,
    street2,
    city,
    state,
    country,
    role,
    status,
    created_by,
    password,
    department,
    designation,
    id,
    aadharcard,
    pancard,
    bankaccount,
    ifsccode,
    accountholder,
    date_of_joining,
    date_of_birth,
    contact_no,
    personal_email,
    middle_name,
    office_type,
    gender,
    timeslot
  } = req.body;

  // Validate required fields
  console.log(role);
  if (
    !email ||
    !first_name ||
    !last_name ||
    !street1 ||
    !city ||
    !state ||
    !country ||
    !password ||
    !department ||
    !designation
  ) {
    return res.status(400).json({ message: "Required fields are missing." });
  }

  // Aadhaar card validation: 12 digits only
  if (aadharcard) {
    if (!/^\d{12}$/.test(aadharcard)) {
      return res.status(400).json({
        message:
          "Invalid Aadhaar card number. It must be a 12-digit numeric value.",
      });
    }
  }
  try {
    // Check if email is already in use
    const existingUser = await db.users.findOne({ where: { email } });
    if (existingUser)
      return res.status(400).json({ message: "Email is already in use." });

    // Generate a unique employee ID
    const generateUniqueEmpId = async () => {
      let newEmpIdNumber = 1;
      while (true) {
        const newEmpId = `Emp${newEmpIdNumber}`;
        const existingEmp = await db.users.findOne({
          where: { emp_id: newEmpId },
        });
        if (!existingEmp) return newEmpId;
        newEmpIdNumber++;
      }
    };

    const newEmpId = await generateUniqueEmpId();

    // Map roles to predefined IDs
    const roleMapping = {
      Employee: "3",
      HR: "2",
      TeamLeader: "4",
      Manager: "5",
    };
    const processedRole = roleMapping[role];
    if (!processedRole)
      return res.status(400).json({ message: "Invalid role provided." });

    const hashedPassword = await bcrypt.hash(password, 10);
    const cleanedDateOfBirth = date_of_birth === "" ? null : date_of_birth;
    const cleanedDateOfjoining =
      date_of_joining === "" ? null : date_of_joining;
    const cleanedOfficeType = office_type === null ? "inOffice" : office_type;

    const newUser = await db.users.create({
      email,
      emp_id: newEmpId,
      first_name,
      last_name,
      street1,
      street2,
      city,
      state,
      country,
      role: processedRole,
      status,
      created_by,
      password: hashedPassword,
      department_id: department,
      designation_id: designation,
      aadharcard,
      pancard,
      bankaccount,
      ifsc_code: ifsccode,
      account_holder_name: accountholder,
      date_of_joining: cleanedDateOfjoining,
      date_of_birth: cleanedDateOfBirth,
      office_type: cleanedOfficeType,
      contact_no,
      personal_email,
      middle_name,
      gender,
      userslot: timeslot || false, // Default to false if not provided
    });

    // console.log(newUser);

    // Log success
    const currentDate = new Date();
    await db.logs.create({
      user_id: id,
      api: "Add Employee",
      message: "Success",
      data: JSON.stringify(newUser),
      ip: logip,
      date: currentDate.toISOString().split("T")[0],
      time: currentDate.toTimeString().split(" ")[0],
    });

    // Respond with success message
    res
      .status(201)
      .json({ message: "User created successfully", user: newUser });
  } catch (error) {
    console.error("Error creating user:", error);

    const currentDate = new Date();
    // Log failure
    await db.logs.create({
      user_id: id,
      api: "Add Employee",
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: currentDate.toISOString().split("T")[0],
      time: currentDate.toTimeString().split(" ")[0],
    });

    // Respond with error message
    res.status(500).json({
      message: "Error occurred while creating user",
      error: error.message,
    });
  }
};

const getAllUsers = async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const search = req.query.search || "";
  const role = req.query.role || "";
  const sortColumn = req.query.sort?.column || "id";
  const sortOrder = req.query.sort?.order || "DESC";
  const toggle = req.query.toggle;
  const offset = (page - 1) * limit;

  const validSortColumns = [
    "id",
    "first_name",
    "last_name",
    "email",
    "emp_id",
    "role",
    "country",
    "state",
    "city",
    "last_login",
    "status",
  ];

  if (!validSortColumns.includes(sortColumn)) {
    return res.status(400).json({ message: "Invalid sort column" });
  }

  try {
    const whereConditions = {
      [Op.and]: [
        {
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
            { email: { [Op.like]: `%${search}%` } },
            { emp_id: { [Op.like]: `%${search}%` } },
          ],
        },

        // Role-based filtering
        role && role !== "All"
          ? role === "RemoteWork"
            ? { office_type: "remoteWork" }
            : Sequelize.where(Sequelize.col("roleDetails.role"), {
                [Op.like]: `%${role}%`,
              })
          : {},

        // Exclude "admin" emp_id
        { emp_id: { [Op.ne]: "admin" } },

        // ✅ Exclude role ID 1 (Admin) unless explicitly requested
        ...(role !== "Admin" && role !== "All"
          ? [{ "$roleDetails.id$": { [Op.notIn]: [1] } }]
          : []),
      ],
    };

    // Status toggle
    if (toggle === "Active") {
      whereConditions[Op.and].push({ status: "1" });
    }
    if (toggle === "Inactive") {
      whereConditions[Op.and].push({ status: "0" });
    }

    // Get filtered users
    const users = await db.users.findAll({
      attributes: [
        "id",
        "email",
        "emp_id",
        "first_name",
        "last_name",
        "country",
        "state",
        "city",
        "street1",
        "street2",
        "last_login",
        "status",
        "middle_name",
        [Sequelize.col("roleDetails.role"), "role"],
      ],
      include: [
        {
          model: db.roles,
          as: "roleDetails",
          attributes: ["role", "id"],
        },
        {
          model: db.cities,
          as: "cityDetails",
          attributes: ["name"],
        },
        {
          model: db.states,
          as: "stateDetails",
          attributes: ["name"],
        },
        {
          model: db.countries,
          as: "countryDetails",
          attributes: ["name"],
        },

        {
          model: db.designations,
          as: "designationDetails",
          attributes: ["designation_name"],
        },
      ],
      where: whereConditions,
      order: [[sortColumn, sortOrder]],
      limit,
      offset,
    });

    // Get total count
    const total = await db.users.count({
      include: [
        {
          model: db.roles,
          as: "roleDetails",
          attributes: [],
        },
      ],
      where: whereConditions,
    });

    res.json({ users, total });
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ message: "Error fetching users" });
  }
};

const getUser = async (req, res) => {
  const id = parseInt(req.params.id, 10); // Ensure `id` is an integer

  try {
    const user = await db.users.findOne({
      where: { id },
      include: [
        {
          model: db.roles,
          as: "roleDetails",
          attributes: ["role"],
        },
        {
          model: db.countries,
          as: "countryDetails",
          attributes: ["id", "name"],
        },
        {
          model: db.states,
          as: "stateDetails",
          attributes: ["id", "name"],
        },
        {
          model: db.cities,
          as: "cityDetails",
          attributes: ["id", "name"],
        },
      ],
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(user);
  } catch (error) {
    console.error("Error fetching user:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
const editProfileofuser = async (req, res) => {
  const { id } = req.params;
  const {
    firstName,
    lastName,
    password,
    middle_name,
    country,
    state,
    city,
    street1,
    street2,
  } = req.body;

  if (!id) {
    return res.status(400).json({ message: "User ID is required." });
  }

  try {
    const currentUser = await db.users.findOne({ where: { id } });
    if (!currentUser) {
      return res.status(404).json({ message: "User not found" });
    }

    const updateFields = {};

    if (firstName) updateFields.first_name = firstName;
    if (lastName) updateFields.last_name = lastName;
    if (middle_name !== null) {
      updateFields.middle_name = middle_name.trim() === "" ? null : middle_name;
    }
    if (country) updateFields.country = country;
    if (state) updateFields.state = state;
    if (city) updateFields.city = city;
    if (street1) updateFields.street1 = street1;
    if (street2) updateFields.street2 = street2;

    if (password && password !== "#####") {
      const hashedPassword = await bcrypt.hash(password, 10);
      updateFields.password = hashedPassword;
    }

    const [affectedRows] = await db.users.update(updateFields, {
      where: { id },
    });

    res
      .status(200)
      .json({ message: "User updated successfully.", affectedRows });
  } catch (error) {
    console.error("Error updating user:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
const updateuser = async (req, res) => {
  const { id } = req.params;
  const logid = req.query.logid;
  const logip = req.query.logip;

  const {
    first_name,
    last_name,
    email,
    emp_id,
    role,
    country,
    state,
    city,
    street1,
    street2,
    department,
    designation,
    status,
    bankaccount,
    ifsccode,
    accountholder,
    adhaarcard,
    pancard,
    date_of_joining,
    date_of_birth,
    contact_no,
    personal_email,
    password,
    empid,
    middle_name,
    office_type,
    gender,
    timeslot
  } = req.body;


  
  // console.log(department, designation);
  if (!id) {
    return res.status(400).json({ message: "User ID is required." });
  }

  let currentUser;
  try {
    currentUser = await db.users.findOne({ where: { id } });
    if (!currentUser)
      return res.status(404).json({ message: "User not found" });
  } catch (error) {
    console.error("Error fetching current user data:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
  // console.log(office_type);
  const updateFields = {};
  if (first_name) updateFields.first_name = first_name;
  if (last_name) updateFields.last_name = last_name;
  if (status) updateFields.status = status;
  if (email) updateFields.email = email;
  if (emp_id) updateFields.emp_id = emp_id;
  if (adhaarcard) updateFields.aadharcard = adhaarcard;
  if (bankaccount) updateFields.bankaccount = bankaccount;
  if (pancard) updateFields.pancard = pancard;
  if (ifsccode) updateFields.ifsc_code = ifsccode;
  if (accountholder) updateFields.account_holder_name = accountholder;
  if (date_of_joining) updateFields.date_of_joining = date_of_joining;
  if (contact_no) updateFields.contact_no = contact_no;
  if (personal_email) updateFields.personal_email = personal_email;
  if (empid) updateFields.emp_id = empid;
  if (office_type) updateFields.office_type = office_type;
  if (middle_name !== null) {
    updateFields.middle_name = middle_name.trim() === "" ? null : middle_name;
  }
  if (date_of_birth) updateFields.date_of_birth = date_of_birth;

  if (password && password !== "#####") {
    const hashedPassword = await bcrypt.hash(password, 10);
    updateFields.password = hashedPassword;
  }
 if (typeof timeslot !== "undefined") {
  updateFields.userslot = timeslot === true; // ensures boolean
}

  if (role) {
    switch (role) {
      case "Employee":
        updateFields.role = 3;
        break;
      case "HR":
        updateFields.role = 2;
        break;
      case "TeamLeader":
        updateFields.role = 4;
        break;
      case "Manager":
        updateFields.role = 5;
        break;
      default:
        return res.status(400).json({ message: "Invalid role provided." });
    }
  }

  if (country) updateFields.country = country;
  if (state) updateFields.state = state;
  if (city) updateFields.city = city;
  if (street1) updateFields.street1 = street1;
  if (street2) updateFields.street2 = street2;
  if (department) updateFields.department_id = department;
  if (designation) updateFields.designation_id = designation;
  if (gender) updateFields.gender = gender;
  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toLocaleTimeString().split(" ")[0];

  try {
    const [affectedRows] = await db.users.update(updateFields, {
      where: { id },
    });

    // Fetch the updated user data
    const updatedUser = await db.users.findOne({
      where: { id },
      attributes: { exclude: ["password"] }, // Exclude sensitive data
    });
    return res.json({
      message: "User updated successfully",
      affectedRows,
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update error:", error);
    return res.status(500).json({ message: "Failed to update user" });
  }
};

const updateUser = async (req, res) => {
  const { id } = req.params;
  const logid = req.query.logid;
  const logip = req.query.logip;
  const {
    first_name,
    last_name,
    email,
    emp_id,
    role,
    country,
    state,
    city,
    street1,
    street2,
    department,
    designation,
    status,
    bankaccount,
    ifsccode,
    accountholder,
    adhaarcard,
    pancard,
    date_of_joining,
    personal_email,
    contact_no,
    office_type,
  } = req.body;

  if (!id) {
    return res.status(400).json({ message: "User ID is required." });
  }

  let currentUser;
  try {
    currentUser = await db.users.findOne({ where: { id } });
    if (!currentUser)
      return res.status(404).json({ message: "User not found" });
  } catch (error) {
    console.error("Error fetching current user data:", error);
    return res.status(500).json({ message: "Internal server error" });
  }

  const updateFields = {};
  // console.log(office_type);
  // Validate and assign first_name, last_name, etc.
  if (first_name) updateFields.first_name = first_name;
  if (last_name) updateFields.last_name = last_name;
  if (status) updateFields.status = status;
  if (email) updateFields.email = email;
  if (emp_id) updateFields.emp_id = emp_id;
  if (date_of_joining) updateFields.date_of_joining = date_of_joining;
  if (contact_no) updateFields.contact_no = contact_no;
  if (personal_email) updateFields.personal_email = personal_email;
  if (office_type) updateFields.office_type = office_type;
  // Aadhaar card validation: If provided, it should be a 12-digit number
  if (adhaarcard) {
    if (adhaarcard === "") {
      updateFields.aadharcard = null; // Set to null if empty
    } else if (!/^\d{12}$/.test(adhaarcard)) {
      return res.status(400).json({
        message:
          "Invalid Aadhaar card number. It must be a 12-digit numeric value.",
      });
    } else {
      updateFields.aadharcard = adhaarcard;
    }
  }

  // PAN card validation: If provided, it should follow the format ABCDE1234F
  if (pancard) {
    const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
    if (!panRegex.test(pancard)) {
      return res.status(400).json({
        message:
          "Invalid PAN card format. It should be in the format: ABCDE1234F.",
      });
    }
    updateFields.pancard = pancard;
  }

  if (bankaccount) {
    const bankAccountRegex = /^\d+$/;
    if (!bankAccountRegex.test(bankaccount)) {
      return res
        .status(400)
        .json({ message: "Bank account must be a numeric value." });
    }
    updateFields.bankaccount = bankaccount;
  }

  if (ifsccode) {
    const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
    if (!ifscRegex.test(ifsccode)) {
      return res
        .status(400)
        .json({ message: "IFSC code must be in the format: ABCD0123456." });
    }
    updateFields.ifsc_code = ifsccode;
  }

  if (accountholder) {
    updateFields.account_holder_name = accountholder;
  }

  if (role) {
    switch (role) {
      case "Employee":
        updateFields.role = 3;
        break;
      case "HR":
        updateFields.role = 2;
        break;
      default:
        return res.status(400).json({ message: "Invalid role provided." });
    }
  }

  // Other fields
  if (country) updateFields.country = country;
  if (state) updateFields.state = state;
  if (city) updateFields.city = city;
  if (street1) updateFields.street1 = street1;
  if (street2) updateFields.street2 = street2;
  if (department) updateFields.department_id = department;
  if (designation) updateFields.designation_id = designation;

  if (Object.keys(updateFields).length === 0) {
    return res.status(400).json({ message: "No fields to update." });
  }

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toLocaleTimeString().split(" ")[0];

  try {
    const [affectedRows] = await db.users.update(updateFields, {
      where: { id },
    });

    if (affectedRows === 0)
      return res.status(404).json({ message: "User not found" });

    await db.logs.create({
      user_id: logid,
      api: `Update User/${id}`,
      message: "Success",
      data: JSON.stringify({
        previous: currentUser,
        updated: { ...currentUser, ...updateFields },
      }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(200).json({ message: "User updated successfully." });
  } catch (error) {
    console.error("Error updating user:", error);
    res.status(500).json({ message: "Failed to update user." });
    await db.logs.create({
      user_id: logid,
      api: `Update User/${id}`,
      message: "Failed",
      data: JSON.stringify({
        previous: currentUser,
        attemptedUpdate: updateFields,
      }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  }
};

const deleteUser = async (req, res) => {
  const { id } = req.params;
  const logid = req.query.logid;
  const logip = req.query.logip;

  if (!id) return res.status(400).json({ message: "Id is required" });
  if (!logid) return res.status(400).json({ message: "Log ID is required" });

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    const currentUser = await db.users.findOne({ where: { id } });

    if (!currentUser) {
      return res.status(404).json({ message: "User not found" });
    }

    // ✅ Check if the user has assigned inventory
    const assignedInventory = await db.AssignInventory.findOne({
      where: { emp_id: currentUser.emp_id },
    });

    if (assignedInventory) {
      return res.status(400).json({
        message:
          "Employee has assigned inventory. Collect the inventory before deleting the Employee.",
      });
    }

    await Promise.all([
      db.applyleave.destroy({ where: { user_id: id } }),
      db.attendances.destroy({ where: { user_id: id } }),
      db.userauthenticate.destroy({ where: { user_id: id } }),
      db.Employeeleavepolicy.destroy({ where: { userid: id } }),
      db.AuthorithedEmployee.destroy({ where: { userId: id } }),
      db.DailyTask.destroy({ where: { user_id: id } }),
      db.users.destroy({ where: { id } }),
    ]);

    await db.logs.create({
      user_id: logid,
      api: `Delete User/${id}`,
      message: "Success",
      data: JSON.stringify(currentUser),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(200).json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Error occurred while deleting user:", error);

    // ✅ Log the failure
    await db.logs.create({
      user_id: logid,
      api: `Delete User/${id}`,
      message: "Failed",
      data: JSON.stringify({ error: error.message, stack: error.stack }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res
      .status(500)
      .json({ message: "Error occurred while deleting user", error });
  }
};

const getAttendance = async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const search = req.query.search || "";
  const empIdParam = req.query.empid;
  const sortColumn = req.query.sort?.column || "id";
  const sortOrder = req.query.sort?.order || "asc";
  const month = parseInt(req.query.month, 10) || null;
  const year = parseInt(req.query.year, 10) || null;
  const startDate = req.query.startDate || null;
  const endDate = req.query.endDate || null;
  const status = req.query.status || null;
  const offset = (page - 1) * limit;

  const validSortColumns = ["id", "in_time", "out_time", "date"];
  if (!validSortColumns.includes(sortColumn)) {
    return res.status(400).json({ message: "Invalid sort column" });
  }
  if (!["asc", "desc"].includes(sortOrder)) {
    return res.status(400).json({ message: "Invalid sort order" });
  }

  try {
    let userIds = [];

    // Find user_id from empid
    if (empIdParam) {
      const users = await db.users.findAll({
        attributes: ["id"],
        where: { emp_id: empIdParam },
      });
      userIds = users.map((user) => user.id);
    }

    // Build date conditions
    const dateConditions = [];
    if (startDate || endDate) {
      if (startDate) dateConditions.push({ date: { [Op.gte]: startDate } });
      if (endDate) dateConditions.push({ date: { [Op.lte]: endDate } });
    } else if (month || year) {
      if (month) {
        dateConditions.push(
          Sequelize.where(Sequelize.fn("MONTH", Sequelize.col("date")), month)
        );
      }
      if (year) {
        dateConditions.push(
          Sequelize.where(Sequelize.fn("YEAR", Sequelize.col("date")), year)
        );
      }
    }

    const whereConditions = {
      [Op.and]: [
        userIds.length > 0 ? { user_id: userIds } : {},
        { user_id: { [Op.ne]: 1 } },
        search
          ? {
              [Op.or]: [
                {
                  id: {
                    [Op.eq]: isNaN(Number(search)) ? null : Number(search),
                  },
                },
                { "$userDetails.first_name$": { [Op.like]: `%${search}%` } },
                { "$userDetails.last_name$": { [Op.like]: `%${search}%` } },
                { "$userDetails.emp_id$": { [Op.like]: `%${search}%` } },
                { "$userDetails.email$": { [Op.like]: `%${search}%` } },
              ],
            }
          : {},
        ...dateConditions,
        status === "AllLeave"
          ? { status: { [Op.in]: ["ShortLeave", "Leave", "Halfday"] } }
          : status
          ? { status }
          : {},
      ],
    };

    // Fetch paginated records
    const attendanceRecords = await db.attendances.findAll({
      include: [
        {
          model: db.users,
          as: "userDetails",
          attributes: [
            "first_name",
            "middle_name",
            "last_name",
            "emp_id",
            "role",
              "userslot",
          ],
          required: true,
          include: [
            {
              model: db.designations,
              as: "designationDetails",
              attributes: ["designation_name"],
            },
            // Uncomment if needed
            // {
            //   model: db.attendances,
            //   as: "attendances",
            //   attributes: [
            //     "id",
            //     "user_id",
            //     "in_time",
            //     "out_time",
            //     "date",
            //     "status",
            //   ],
            // },
          ],
        },
      ],

      attributes: [
        "id",
        "user_id",
        "in_time",
        "out_time",
        "date",
        "comment",
        "status",
        "slot_time",
      
        "useragent",
        [
          Sequelize.literal(
            `CONCAT(userDetails.first_name, ' ', 
                    IFNULL(CONCAT(userDetails.middle_name, ' '), ''), 
                    userDetails.last_name, 
                    ' (', \`userDetails->designationDetails\`.designation_name, ')')`
          ),
          "fullname",
        ],
      ],
      where: whereConditions,
      order: [[sortColumn, sortOrder]],
      limit,
      offset,
    });

    // Filter out admin
    const filteredRecords = attendanceRecords.filter(
      (record) => record.userDetails.role !== "Admin"
    );

    // Count total
    const total = await db.attendances.count({
      include: [
        {
          model: db.users,
          as: "userDetails",
          attributes: [],
        },
      ],
      where: whereConditions,
    });

    res.json({
      success: true,
      attendance: filteredRecords,
      total,
    });
  } catch (error) {
    console.error("Error fetching attendance records:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};
const saveComment = async (req, res) => {
  const { id } = req.params;
  const { comment } = req.body;
  const logid = req.query.logid;
  const logip = req.query.logip;

  if (!comment) {
    return res
      .status(400)
      .json({ success: false, message: "Comment is required" });
  }

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    const attendanceRecord = await db.attendances.findOne({ where: { id } });

    if (!attendanceRecord) {
      return res
        .status(404)
        .json({ success: false, message: "Attendance record not found" });
    }

    const [updated] = await db.attendances.update(
      { comment },
      { where: { id } }
    );

    if (updated) {
      res.json({ success: true, message: "Comment added successfully" });
    }

    await db.logs.create({
      user_id: logid,
      api: `Add Comment/${id}`,
      message: "Success",
      data: JSON.stringify({
        previousComment: attendanceRecord.comment,
        newComment: comment,
      }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  } catch (error) {
    console.error("Error updating comment:", error);
    res.status(500).json({ success: false, message: "Error updating comment" });
    await db.logs.create({
      user_id: logid,
      api: `Add Comment/${id}`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  }
};

const deleteAttendance = async (req, res) => {
  const { id } = req.params;
  const logid = req.query.logid;
  const logip = req.query.logip;

  if (!id) {
    return res
      .status(400)
      .json({ success: false, message: "Attendance ID is required" });
  }

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    // ✅ 1. Fetch attendance record before deletion
    const attendanceRecord = await db.attendances.findOne({ where: { id } });

    if (!attendanceRecord) {
      return res
        .status(404)
        .json({ success: false, message: "Attendance record not found" });
    }

    // ✅ 2. Delete attendance
    await db.attendances.destroy({ where: { id } });

    // ✅ 3. Log full deleted data
    await db.logs.create({
      user_id: logid,
      api: `Delete Attendance/${id}`,
      message: "Success",
      data: JSON.stringify(attendanceRecord), // Save the entire record!
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.json({
      success: true,
      message: "Attendance record deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting attendance record:", error);
    res
      .status(500)
      .json({ success: false, message: "Error deleting attendance record" });

    await db.logs.create({
      user_id: logid,
      api: `Delete Attendance/${id}`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  }
};

const capitalizeStatus = (status) => {
  if (!status) return null;
  return status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
};

const saveRecord = async (req, res) => {
  const { id } = req.params;
  const { in_time, out_time, date, status, comment, leaveType } = req.body;
  const logid = req.query.logid;
  const logip = req.query.logip;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    // Fetch attendance
    const attendanceRecord = await db.attendances.findOne({
      where: { id },
      attributes: ["user_id", "status", "comment", "date"],
    });

    if (!attendanceRecord) {
      return res
        .status(404)
        .json({ success: false, message: "Attendance not found" });
    }

    const userId = attendanceRecord.user_id;

    // If date is changed, check for conflict
    if (date !== attendanceRecord.date) {
      const existingRecord = await db.attendances.findOne({
        where: {
          user_id: userId,
          date: date,
        },
        attributes: ["id"],
      });

      if (existingRecord) {
        return res.status(409).json({
          success: false,
          message: `Attendance already exists for ${date}. attendance Id : ${existingRecord.id}`,
          existingAttendanceId: existingRecord.id,
        });
      }
    }

    // Role check
    if (parseInt(userId) === parseInt(logid)) {
      return res
        .status(403)
        .json({ success: false, message: "HR can't edit self-attendance" });
    }

    const [logUser, targetUser] = await Promise.all([
      db.users.findOne({ where: { id: logid }, attributes: ["role"] }),
      db.users.findOne({ where: { id: userId }, attributes: ["role"] }),
    ]);

    if (!logUser || !targetUser) {
      return res
        .status(404)
        .json({ success: false, message: "User roles not found" });
    }

    if (parseInt(logUser.role) === 2 && parseInt(targetUser.role) === 2) {
      return res.status(403).json({
        success: false,
        message: "HR cannot edit other HRs. Ask admin.",
      });
    }

    // Format status correctly for ENUM
    const formattedStatus = capitalizeStatus(status);

    // Set in/out time to null if leave
    const updatedInTime =
      formattedStatus === "Leave" || !in_time?.trim() ? null : in_time.trim();
    const updatedOutTime =
      formattedStatus === "Leave" || !out_time?.trim() ? null : out_time.trim();

    // Update attendance
    await db.attendances.update(
      {
        in_time: updatedInTime,
        out_time: updatedOutTime,
        date,
        status: formattedStatus,
        comment,
        leavetype: leaveType,
      },
      { where: { id } }
    );

    // Create log
    await db.logs.create({
      user_id: logid,
      api: `Edit Attendance/${id}`,
      message: "Success",
      data: JSON.stringify({
        previous: attendanceRecord,
        new: {
          in_time: updatedInTime,
          out_time: updatedOutTime,
          date,
          status: formattedStatus,
          comment,
          leavetype: leaveType,
        },
      }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.json({
      success: true,
      message: "Attendance updated successfully.",
    });
  } catch (error) {
    console.error("Error:", error);

    await db.logs.create({
      user_id: logid,
      api: `Edit Attendance/${id}`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};

const viewUser = async (req, res) => {
  const { id } = req.params;
  const { Getrole } = req.query;

  try {
    // Restrict access if HR tries to access user with ID 1
    if (Getrole === "HR" && id === "1") {
      return res.status(403).json({
        success: false,
        message: "Access denied for this user.",
      });
    }

    // Parse id to integer (safe and consistent)
    const userId = parseInt(id, 10);
    if (isNaN(userId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid user ID." });
    }

    // Fetch user with all relations
    const user = await db.users.findOne({
      where: { id: userId },
      include: [
        {
          model: db.roles,
          as: "roleDetails",
          attributes: ["id", "role"],
        },
        {
          model: db.countries,
          as: "countryDetails",
          attributes: ["id", "name"],
        },
        {
          model: db.states,
          as: "stateDetails",
          attributes: ["id", "name"],
        },
        {
          model: db.cities,
          as: "cityDetails",
          attributes: ["id", "name"],
        },
        {
          model: db.departments,
          as: "departmentDetails",
          attributes: ["department_name"],
        },
        {
          model: db.designations,
          as: "designationDetails",
          attributes: ["designation_name"],
        },
        // {
        //   model: db.attendances,
        //   as: "attendances",
        //   attributes: [
        //     "id",
        //     "user_id",
        //     "in_time",
        //     "out_time",
        //     "date",
        //     "status",
        //   ],
        // },
      ],
    });

    // Check if user exists first before querying leave
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    if (user.image) {
      const normalizedPath = path.join(
        process.cwd(),
        user.image.replace(/\\/g, "/")
      );

      if (!fs.existsSync(normalizedPath)) {
        user.image = null;
      }
    }

    const userleave = await db.Employeeleavepolicy.findOne({
      where: { userid: user.id },
    });

    return res.json({
      success: true,
      user,
      userleave: userleave || {},
    });
  } catch (error) {
    console.error("Error retrieving user:", error);
    return res
      .status(500)
      .json({ success: false, message: "Error retrieving user" });
  }
};

const viewUserAttendance = async (req, res) => {
  const { id } = req.params;

  try {
    const today = new Date();
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 6); // Include today

    const attendanceRecords = await db.attendances.findAll({
      where: {
        user_id: id,
        date: {
          [db.Sequelize.Op.between]: [sevenDaysAgo, today],
        },
      },
      order: [["date", "DESC"]],
    });

    res.json(attendanceRecords);
  } catch (error) {
    console.error("Error fetching attendance records:", error);
    res.status(500).json({ message: "Internal Server Error" });
  }
};

const logs = async (req, res) => {
  const {
    page = 1,
    limit = 10,
    search = "",
    sortBy = "id",
    sortOrder = "ASC",
    startDate,
    endDate,
    getrole,
  } = req.query;
  const offset = (page - 1) * limit;
  try {
    const whereClause = {
      [Op.or]: [
        { user_id: { [Op.like]: `%${search}%` } },
        { api: { [Op.like]: `%${search}%` } },
      ],
    };
    if (startDate && endDate) {
      whereClause.date = {
        [Op.between]: [new Date(startDate), new Date(endDate)],
      };
    }

    const { count, rows } = await db.logs.findAndCountAll({
      where: whereClause,
      limit: parseInt(limit),
      offset: parseInt(offset),
      order: [[sortBy, sortOrder.toUpperCase()]],
    });

    res.json({
      logs: rows,
      total: count,
    });
  } catch (error) {
    console.error("Error fetching logs:", error);
    res.status(500).json({ error: "An error occurred while fetching logs" });
  }
};

const deletelog = async (req, res) => {
  const id = req.params.id;
  try {
    const result = await db.logs.destroy({
      where: { id: id },
    });
    res.json(result);
  } catch (error) {
    res.json(error);
  }
};

const adddepartment = async (req, res) => {
  const departmentname = req.body.name;
  const logid = req.body.logid;
  const logip = req.body.logip;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    const existingDepartment = await db.departments.findOne({
      where: { department_name: departmentname },
    });

    if (existingDepartment) {
      return res.status(409).json({ message: "Department already exists" });
    }

    const result = await db.departments.create({
      department_name: departmentname,
    });

    await db.logs.create({
      user_id: logid,
      api: `Add Department`,
      message: "Success",
      data: JSON.stringify({ new_department: result }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(201).json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });

    await db.logs.create({
      user_id: logid,
      api: `Add Department`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  }
};

const getdepartmentdetail = async (req, res) => {
  const { page = 1, limit = 10, search = "", sortOrder = "desc" } = req.query;

  const offset = (page - 1) * limit;

  try {
    const { count, rows } = await db.departments.findAndCountAll({
      where: {
        department_name: {
          [Op.like]: `%${search}%`,
        },
      },
      order: [["id", sortOrder]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.json({
      total: count,
      departments: rows,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
    });
  } catch (error) {
    console.error("Error fetching department details:", error);
    res
      .status(500)
      .json({ message: "Internal Server Error", error: error.message });
  }
};

const editdepartment = async (req, res) => {
  const { id } = req.params;
  const department_name = req.body.name;
  const logid = req.body.logid;
  const logip = req.body.logip;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    const existingDepartment = await db.departments.findOne({
      where: {
        department_name: department_name,
        id: { [db.Sequelize.Op.ne]: id },
      },
    });

    if (existingDepartment) {
      return res
        .status(400)
        .json({ success: false, message: "Department name already exists" });
    }

    const currentDepartment = await db.departments.findOne({ where: { id } });
    if (!currentDepartment) {
      return res
        .status(404)
        .json({ success: false, message: "Department not found" });
    }

    const [updated] = await db.departments.update(
      { department_name },
      { where: { id } }
    );

    if (updated) {
      await db.logs.create({
        user_id: logid,
        api: `Edit Department/${id}`,
        message: "Success",
        data: JSON.stringify({
          old_department: currentDepartment.department_name,
          new_department: department_name,
        }),
        ip: logip,
        date: dateString,
        time: timeString,
      });

      return res.json({
        success: true,
        message: "Department updated successfully",
      });
    } else {
      return res
        .status(404)
        .json({ success: false, message: "Department not found" });
    }
  } catch (error) {
    console.error("Error updating department:", error);
    await db.logs.create({
      user_id: logid,
      api: `Edit Department/${id}`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
    return res
      .status(500)
      .json({ success: false, message: "Error updating department" });
  }
};

const deletedepartment = async (req, res) => {
  const id = req.params.id;
  const logid = req.query.logid;
  const logip = req.query.logip;

  try {
    const currentDepartment = await db.departments.findOne({ where: { id } });
    if (!currentDepartment) {
      return res.status(404).json({ message: "Department not found" });
    }

    const result = await db.departments.destroy({
      where: { id },
    });

    const currentDate = new Date();
    const dateString = currentDate.toISOString().split("T")[0];
    const timeString = currentDate.toTimeString().split(" ")[0];

    await db.logs.create({
      user_id: logid,
      api: `Delete Department/${id}`,
      message: result > 0 ? "Success" : "Failed",
      data: JSON.stringify({
        department_id: id,
        department_name: currentDepartment.department_name,
      }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    if (result === 0) {
      return res.status(404).json({ message: "Department not found" });
    }

    res.status(200).json({ message: "Department deleted successfully" });
  } catch (error) {
    console.error("Error deleting department:", error);

    if (error.name === "SequelizeForeignKeyConstraintError") {
      return res.status(400).json({
        message:
          "This department cannot be deleted because it is associated with other records.",
      });
    }

    const currentDate = new Date();
    const dateString = currentDate.toISOString().split("T")[0];
    const timeString = currentDate.toTimeString().split(" ")[0];

    await db.logs.create({
      user_id: logid,
      api: `Delete Department/${id}`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(500).json({ message: "Server error" });
  }
};

const adddesignation = async (req, res) => {
  const designationName = req.body.name;
  const logid = req.body.logid;
  const logip = req.body.logip;

  try {
    const existingDesignation = await db.designations.findOne({
      where: { designation_name: designationName },
    });

    if (existingDesignation) {
      return res.status(409).json({ message: "Designation already exists" });
    }

    const result = await db.designations.create({
      designation_name: designationName,
    });

    res.status(201).json(result);

    const currentDate = new Date();
    const dateString = currentDate.toISOString().split("T")[0];
    const timeString = currentDate.toTimeString().split(" ")[0];

    await db.logs.create({
      user_id: logid,
      api: `Add Designation`,
      message: "Success",
      data: JSON.stringify({ designation_name: designationName }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });

    const currentDate = new Date();
    const dateString = currentDate.toISOString().split("T")[0];
    const timeString = currentDate.toTimeString().split(" ")[0];

    await db.logs.create({
      user_id: logid,
      api: `Add Designation`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  }
};

const getdesignation = async (req, res) => {
  const { page = 1, limit = 10, search = "", sortOrder = "desc" } = req.query;

  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(Math.max(1, parseInt(limit, 10) || 10), 100);
  const offset = (parsedPage - 1) * parsedLimit;

  try {
    const { count, rows } = await db.designations.findAndCountAll({
      where: {
        designation_name: {
          [Op.like]: `%${search.replace(/[%_]/g, "\\$&")}%`,
        },
      },
      order: [["id", sortOrder]],
      limit: parsedLimit,
      offset: offset,
    });

    res.json({
      total: count,
      designations: rows,
      totalPages: Math.ceil(count / parsedLimit),
      currentPage: parsedPage,
    });
  } catch (error) {
    console.error("Error fetching designation details:", error);
    res
      .status(500)
      .json({ message: "Internal Server Error", error: error.message });
  }
};

const editdesignation = async (req, res) => {
  const { id } = req.params;
  const designation_name = req.body.name;
  const logid = req.body.logid;
  const logip = req.body.logip;

  try {
    const existingDesignation = await db.designations.findOne({
      where: {
        designation_name: designation_name,
        id: { [db.Sequelize.Op.ne]: id },
      },
    });

    if (existingDesignation) {
      return res
        .status(400)
        .json({ success: false, message: "Designation name already exists" });
    }

    const [updated] = await db.designations.update(
      { designation_name },
      { where: { id } }
    );

    if (updated) {
      const currentDate = new Date();
      const dateString = currentDate.toISOString().split("T")[0];
      const timeString = currentDate.toTimeString().split(" ")[0];

      await db.logs.create({
        user_id: logid,
        api: `Edit Designation/${id}`,
        message: "Success",
        data: JSON.stringify({ designation_name }),
        ip: logip,
        date: dateString,
        time: timeString,
      });

      return res.json({
        success: true,
        message: "Designation updated successfully",
      });
    } else {
      return res
        .status(404)
        .json({ success: false, message: "Designation not found" });
    }
  } catch (error) {
    console.error("Error updating designation:", error);
    const currentDate = new Date();
    const dateString = currentDate.toISOString().split("T")[0];
    const timeString = currentDate.toTimeString().split(" ")[0];

    await db.logs.create({
      user_id: logid,
      api: `Edit Designation/${id}`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res
      .status(500)
      .json({ success: false, message: "Error updating designation" });
  }
};

const deletedesignation = async (req, res) => {
  const id = req.params.id;
  const logid = req.query.logid;
  const logip = req.query.logip;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    const result = await db.designations.destroy({
      where: { id: id },
    });

    if (result === 0) {
      await db.logs.create({
        user_id: logid,
        api: `Delete Designation/${id}`,
        message: "Failed",
        data: JSON.stringify({ error: "Designation not found" }),
        ip: logip,
        date: dateString,
        time: timeString,
      });
      return res.status(404).json({ message: "Designation not found" });
    }

    await db.logs.create({
      user_id: logid,
      api: `Delete Designation/${id}`,
      message: "Success",
      data: JSON.stringify({ designation_id: id }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(200).json({ message: "Designation deleted successfully" });
  } catch (error) {
    console.error("Error deleting designation:", error);

    if (error.name === "SequelizeForeignKeyConstraintError") {
      await db.logs.create({
        user_id: logid,
        api: `Delete Designation/${id}`,
        message: "Failed",
        data: JSON.stringify({ error: "Foreign key constraint violation" }),
        ip: logip,
        date: dateString,
        time: timeString,
      });
      return res.status(400).json({
        message:
          "This designation cannot be deleted because it is associated with other records.",
      });
    }

    await db.logs.create({
      user_id: logid,
      api: `Delete Designation/${id}`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(500).json({ message: "Server error" });
  }
};

const getadmindepartment = async (req, res) => {
  try {
    const result = await db.departments.findAll();
    res.json(result);
  } catch (error) {
    res.json(error);
  }
};

const getadmindesignation = async (req, res) => {
  try {
    const result = await db.designations.findAll();
    res.json(result);
  } catch (error) {
    res.json(error);
  }
};

const allattendancedownload = async (req, res) => {
  const logid = req.query.logid;
  const logip = req.query.logip;

  const search = req.query.search || "";
  const empIdParam = req.query.empid || "";
  const startDate = req.query.startDate || null;
  const endDate = req.query.endDate || null;
  const status = req.query.status || null;
  const month = parseInt(req.query.month, 10) || null;
  const year = parseInt(req.query.year, 10) || null;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    let userIds = [];

    if (empIdParam) {
      const users = await db.users.findAll({
        attributes: ["id"],
        where: { emp_id: empIdParam },
      });
      userIds = users.map((user) => user.id);
    }

    const dateConditions = [];
    if (startDate || endDate) {
      if (startDate) dateConditions.push({ date: { [Op.gte]: startDate } });
      if (endDate) dateConditions.push({ date: { [Op.lte]: endDate } });
    } else if (month || year) {
      if (month) {
        dateConditions.push(
          Sequelize.where(Sequelize.fn("MONTH", Sequelize.col("date")), month)
        );
      }
      if (year) {
        dateConditions.push(
          Sequelize.where(Sequelize.fn("YEAR", Sequelize.col("date")), year)
        );
      }
    }

    const whereConditions = {
      [Op.and]: [
        userIds.length > 0 ? { user_id: userIds } : {},
        { user_id: { [Op.ne]: 1 } },
        search
          ? {
              [Op.or]: [
                {
                  id: {
                    [Op.eq]: isNaN(Number(search)) ? null : Number(search),
                  },
                },
                { "$userDetails.first_name$": { [Op.like]: `%${search}%` } },
                { "$userDetails.last_name$": { [Op.like]: `%${search}%` } },
                { "$userDetails.emp_id$": { [Op.like]: `%${search}%` } },
                { "$userDetails.email$": { [Op.like]: `%${search}%` } },
              ],
            }
          : {},
        ...dateConditions,
        status ? { status } : {},
      ],
    };

    const results = await db.attendances.findAll({
      include: [
        {
          model: db.users,
          as: "userDetails",
          attributes: [
            "first_name",
            "middle_name",
            "last_name",
            "emp_id",
            "email",
            "role",
          ],
          required: true,
        },
      ],
      attributes: [
        "id",
        "user_id",
        "in_time",
        "out_time",
        "date",
        "comment",
        "status",
        "useragent",
      ],
      where: whereConditions,
      order: [["date", "DESC"]],
    });

    // Filter out Admins to match getAttendance logic
    const filteredResults = results.filter(
      (record) => record.userDetails.role !== "Admin"
    );

    if (filteredResults.length <= 0) {
      return res
        .status(204)
        .json({ success: true, message: "No matching data found." });
    }

    const transformedResults = filteredResults.map((item) => {
      const att = item.get({ plain: true });
      const user = att.userDetails;
      const fullName = `${user.first_name} ${
        user.middle_name ? user.middle_name + " " : ""
      }${user.last_name} (${user.emp_id})`;

      return {
        fullname: fullName,
        emp_id: user.emp_id,
        email: user.email,
        date: att.date,
        in_time: att.in_time || "N/A",
        out_time: att.out_time || "N/A",
        status: att.status,
        comment: att.comment || "",
        useragent: att.useragent || "",
      };
    });

    const csv = new Parser().parse(transformedResults);

    res.header("Content-Type", "text/csv");
    res.attachment("Attendance.csv");
    res.send(csv);

    await db.logs.create({
      user_id: logid,
      api: `All Attendance Download`,
      message: "Success",
      data: JSON.stringify({ downloaded_records: transformedResults.length }),
      ip: logip,
      date: dateString,
      time: timeString,
    });
  } catch (error) {
    console.error("Error generating attendance CSV:", error);

    await db.logs.create({
      user_id: logid,
      api: `All Attendance Download`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(500).send("Error generating attendance CSV");
  }
};

const admincountLeaveNotifications = async (req, res) => {
  try {
    const users = await db.users.findAll({
      where: {
        role: {
          [db.Sequelize.Op.or]: [2, 3, 4, 5],
        },
      },
      attributes: ["id"],
    });

    const userIds = users.map((user) => user.id);

    const count = await db.applyleave.count({
      where: {
        status: null,
        user_id: {
          [db.Sequelize.Op.in]: userIds,
        },
      },
    });

    res.status(200).json({ count: count || 0 });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "An error occurred", error: error.message });
  }
};

const hradmincountLeaveNotifications = async (req, res) => {
  const { userid } = req.query;

  try {
    // 1. Count pending leaves from other employees (excluding self)
    const employeeUsers = await db.users.findAll({
      where: {
        role: { [db.Sequelize.Op.in]: [3, 4, 5] },
        id: { [db.Sequelize.Op.ne]: userid }, // exclude self
      },
      attributes: ["id"],
    });

    const employeeIds = employeeUsers.map((user) => user.id);

    const employeeLeaveCount = await db.applyleave.count({
      where: {
        user_id: { [db.Sequelize.Op.in]: employeeIds },
        status: null, // Pending
      },
    });

    const ownNotificationCount = await db.applyleave.count({
      where: {
        user_id: userid,
        status: { [db.Sequelize.Op.not]: null },
        [db.Sequelize.Op.or]: [{ seenuser: null }, { seenuser: 0 }],
      },
    });

    const total = employeeLeaveCount + ownNotificationCount;

    res.status(200).json({ count: total });
  } catch (error) {
    console.error("Error in hradmincountLeaveNotifications:", error);
    res
      .status(500)
      .json({ message: "An error occurred", error: error.message });
  }
};

const adminshowleaveDatanotification = async (req, res) => {
  try {
    const { role } = req.query;
    // console.log(role);
    const leaveRequests = await db.applyleave.findAll({
      include: [
        {
          model: db.users,
          as: "userDetails",
          required: true,
          attributes: [
            "first_name",
            "middle_name",
            "last_name",
            "emp_id",
            "role",
          ],
          where: {
            role: {
              [db.Sequelize.Op.notIn]: [1],
            },
          },
        },
      ],
      where: {
        status: null,
      },
      order: [["id", "DESC"]],
      raw: true,
      nest: true, // helps maintain nested structure with raw
    });

    // Map role values to role_name
    const formattedLeaveRequests = leaveRequests.map((request) => {
      const role = request.userDetails.role;
      const role_name =
        role === 2
          ? "HR"
          : role === 3
          ? "Employee"
          : role === 4
          ? "TeamLeader"
          : role === 5
          ? "Manager"
          : "Unknown";

      return {
        ...request,
        userDetails: {
          ...request.userDetails,
          role_name,
        },
      };
    });

    const nullStatusCount = await db.applyleave.count({
      where: {
        status: null,
      },
    });

    res.json({ leaveRequests: formattedLeaveRequests, nullStatusCount });
  } catch (error) {
    console.error(error);
    res
      .status(500)
      .json({ message: "An error occurred", error: error.message });
  }
};

const hradminshowleaveDatanotification = async (req, res) => {
  try {
    const leaveRequests = await db.applyleave.findAll({
      include: [
        {
          model: db.users,
          as: "userDetails",
          required: true,
          attributes: ["first_name", "middle_name", "last_name", "emp_id"],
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

const adminshowAllLeaveuser = async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const offset = (page - 1) * limit;
  const startdate = req.query.startdate || "";
  const enddate = req.query.enddate || "";

  const search = req.query.search || "";
  const status = req.query.status || "";
  const sortColumn = req.query.sort?.column || "id";
  const sortOrder = req.query.sort?.order || "asc";
  const leave = req.query.leave;

  const validSortColumns = [
    "id",
    "apply_date",
    "status",
    "first_name",
    "last_name",
    "emp_id",
  ];

  if (!validSortColumns.includes(sortColumn)) {
    return res.status(400).json({ message: "Invalid sort column" });
  }

  const dateConditions = {};
  if (startdate && enddate) {
    dateConditions.start_date = { [Op.between]: [startdate, enddate] };
  } else if (startdate) {
    dateConditions.start_date = { [Op.gte]: startdate };
  } else if (enddate) {
    dateConditions.start_date = { [Op.lte]: enddate };
  }
  try {
    // ✅ Leave status filter
    const filters = {};
    if (status) {
      filters.status = status;
    }

    if (leave) {
      if (leave === "Approved") {
        filters.status = "Approved";
      } else if (leave === "Rejected") {
        filters.status = "Reject";
      } else if (leave === "Pending") {
        filters.status = null;
      }
    }

    // ✅ Combined search in root where
    const whereConditions = {
      [Op.and]: [
        filters,
        dateConditions,
        search && {
          [Op.or]: [
            { id: { [Op.like]: `%${search}%` } },
            { "$userDetails.emp_id$": { [Op.like]: `%${search}%` } },
            Sequelize.where(
              Sequelize.fn(
                "concat",
                Sequelize.col("userDetails.first_name"),
                " ",
                Sequelize.col("userDetails.middle_name"),
                " ",
                Sequelize.col("userDetails.last_name")
              ),
              {
                [Op.like]: `%${search}%`,
              }
            ),
          ],
        },
      ].filter(Boolean),
    };

    // ✅ Only role filter goes in include
    const userWhereConditions = {
      role: { [Op.notIn]: [1] },
    };

    const leaveRequests = await db.applyleave.findAll({
      include: [
        {
          model: db.users,
          as: "userDetails",
          required: true,
          attributes: ["first_name", "middle_name", "last_name", "emp_id"],
          where: userWhereConditions,
          include: [
            {
              model: db.designations,
              as: "designationDetails",
              attributes: ["designation_name"],
            },
          ],
        },
      ],
      where: whereConditions,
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
          where: userWhereConditions,
        },
      ],
      where: whereConditions,
    });

    res.json({ data: leaveRequests, totalCount: total });
  } catch (error) {
    console.error("Error fetching leave users:", error);
    res.status(500).json({ message: "Error fetching leave users" });
  }
};

const employeelistdownload = async (req, res) => {
  const logid = req.query.logid;
  const logip = req.query.logip;

  // Filters
  const search = req.query.search || "";
  const role = req.query.role || "";
  const toggle = req.query.toggle;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    // ✅ Build dynamic filters just like getAllUsers (NO pagination here)
    const whereConditions = {
      [Op.and]: [
        {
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
            { email: { [Op.like]: `%${search}%` } },
            { emp_id: { [Op.like]: `%${search}%` } },
          ],
        },

        role && role !== "All"
          ? role === "RemoteWork"
            ? { office_type: "remoteWork" }
            : Sequelize.where(Sequelize.col("roleDetails.role"), {
                [Op.like]: `%${role}%`,
              })
          : {},

        { emp_id: { [Op.ne]: "admin" } },

        ...(role !== "Admin" && role !== "All"
          ? [{ "$roleDetails.id$": { [Op.notIn]: [1] } }]
          : []),
      ],
    };

    if (toggle === "Active") {
      whereConditions[Op.and].push({ status: "1" });
    }
    if (toggle === "Inactive") {
      whereConditions[Op.and].push({ status: "0" });
    }

    // ✅ Get matching users
    const results = await db.users.findAll({
      attributes: [
        "first_name",
        "middle_name",
        "last_name",
        "email",
        "emp_id",
        "date_of_joining",
        "date_of_birth",
        "contact_no",
        "personal_email",
        "aadharcard",
        "pancard",
        "bankaccount",
        "ifsc_code",
        "account_holder_name",
      ],
      include: [
        {
          model: db.departments,
          as: "departmentDetails",
          attributes: ["department_name"],
        },
        {
          model: db.designations,
          as: "designationDetails",
          attributes: ["designation_name"],
        },
        {
          model: db.roles,
          as: "roleDetails",
          attributes: ["role"],
        },
        {
          model: db.cities,
          as: "cityDetails",
          attributes: ["name"],
        },
        {
          model: db.states,
          as: "stateDetails",
          attributes: ["name"],
        },
        {
          model: db.countries,
          as: "countryDetails",
          attributes: ["name"],
        },
      ],
      where: whereConditions,
      order: [["id", "DESC"]],
    });

    // ✅ Format data for CSV
    const transformedResults = results.map((item) => ({
      fullname: item.middle_name
        ? `${item.first_name} ${item.middle_name} ${item.last_name}`
        : `${item.first_name} ${item.last_name}`,
      email: item.email,
      emp_id: item.emp_id,
      date_of_joining: item.date_of_joining,
      date_of_birth: item.date_of_birth,
      contact_number: item.contact_no,
      personal_email: item.personal_email,
      adhaarcard: item.aadharcard,
      pancard: item.pancard,
      bankaccount: item.bankaccount,
      ifsc_code: item.ifsc_code,
      account_holder_name: item.account_holder_name,
      department: item.departmentDetails
        ? item.departmentDetails.department_name
        : "N/A",
      designation: item.designationDetails
        ? item.designationDetails.designation_name
        : "N/A",
      role: item.roleDetails ? item.roleDetails.role : "N/A",
      city: item.cityDetails ? item.cityDetails.name : "N/A",
      state: item.stateDetails ? item.stateDetails.name : "N/A",
      country: item.countryDetails ? item.countryDetails.name : "N/A",
    }));

    const csv = new Parser().parse(transformedResults);

    res.header("Content-Type", "text/csv");
    res.attachment("EmployeeList.csv");
    res.send(csv);

    await db.logs.create({
      user_id: logid,
      api: `Download EmployeeList`,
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
      api: `Download EmployeeList`,
      message: "Failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    res.status(500).send("Error generating CSV");
  }
};
const countTodayAttendance = async (req, res) => {
  try {
    const today = new Date();
    const startOfDay = new Date(today.setHours(0, 0, 0, 0));
    const endOfDay = new Date(today.setHours(23, 59, 59, 999));

    const count = await db.attendances.count({
      where: {
        date: {
          [Op.gte]: startOfDay,
          [Op.lte]: endOfDay,
        },
        in_time: {
          [Op.ne]: null,
        },
      },
    });

    res.json({ count });
  } catch (error) {
    console.error("Error counting today's attendance:", error);
    res.status(500).json({ message: "Error counting attendance" });
  }
};

const countApprovedLeaves = async (req, res) => {
  try {
    const today = moment().startOf("day").format("YYYY-MM-DD");

    const count = await db.attendances.count({
      where: {
        status: {
          [Op.in]: ["Leave", "ShortLeave", "Halfday"],
        },
        date: today,
      },
    });

    res.json({ count });
  } catch (error) {
    console.error("Error counting approved leaves:", error);
    res.status(500).json({ message: "Error counting approved leaves" });
  }
};

const AddattandanceAdmin = async (req, res) => {
  const { empId, in_time, out_time, date, status, comment, leaveType } =
    req.body;
  const logid = req.query.logid;
  const logip = req.query.logip;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  if (!empId || !date || !status) {
    return res.status(400).json({ message: "All fields are required" });
  }

  try {
    const employee = await db.users.findOne({
      where: { emp_id: empId },
      attributes: ["id"],
    });

    if (!employee) {
      return res.status(404).json({ message: "Employee not found" });
    }

    const existingAttendance = await db.attendances.findOne({
      where: {
        user_id: employee.id,
        date: date,
      },
      attributes: ["id", "in_time", "out_time", "status"],
    });

    if (existingAttendance) {
      return res.status(200).json({
        isexist: true,
        message: `Attendance already exists for this employee on ${date} with InTime: ${existingAttendance.in_time} and OutTime: ${existingAttendance.out_time} and status ${existingAttendance.status}`,
        attendanceId: existingAttendance.id,
      });
    }

    const attendanceData = {
      user_id: employee.id,
      in_time: in_time?.trim() ? in_time : null,
      out_time: out_time?.trim() ? out_time : null,
      date,
      status,
      comment,
      leavetype: leaveType,
    };

    await db.attendances.create(attendanceData);
    await db.logs.create({
      user_id: logid,
      api: `Add Attendance`,
      message: "success",
      data: JSON.stringify({ empId, in_time, out_time, date, status, comment }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(201).json({ message: "Attendance added successfully" });
  } catch (error) {
    console.error("Error adding attendance:", error);

    await db.logs.create({
      user_id: logid,
      api: `Add Attendance`,
      message: "failed",
      data: JSON.stringify({ error: error.message }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};

const searchUser = async (req, res) => {
  try {
    const userAll = await db.users.findAll();

    const filteredUsers = userAll.filter((user) => user.emp_id !== "admin");

    if (filteredUsers.length === 0) {
      return res
        .status(404)
        .json({ message: "No users found excluding admins." });
    }

    const userIds = filteredUsers.map((user) => user.emp_id);
    res.json(userIds);
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ error: "An error occurred while fetching users." });
  }
};

const geteditleave = async (req, res) => {
  const { id } = req.params;

  try {
    const attendanceRecord = await db.applyleave.findOne({
      include: {
        model: db.users,
        as: "userDetails",
        attributes: ["first_name", "last_name", "emp_id", "role"],
        required: true,
      },
      attributes: [
        "id",
        "user_id",
        "apply_date",
        "start_date",
        "end_date", // Fixed: use 'end_date' consistently
        "comment",
        "type",
        "policytype",
        "handleby",
        "shortOutTime",
        "shortInTime",
        "status",
        [
          Sequelize.fn(
            "CONCAT",
            Sequelize.col("userDetails.first_name"),
            " ",
            Sequelize.col("userDetails.last_name")
          ),
          "fullname",
        ],
      ],
      where: {
        id: id,
      },
    });

    if (!attendanceRecord) {
      return res
        .status(404)
        .json({ success: false, message: "Attendance record not found" });
    }

    res.json({
      success: true,
      record: attendanceRecord,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "An error occurred while fetching attendance data",
      error: error.message,
    });
  }
};

const editleave = async (req, res) => {
  const { id } = req.params;
  const {
    start_date,
    end_date,
    shortOutTime,
    shortInTime,
    status,
    type,
    comment: reason,
    logid,
    logip,
    leaveTypepolicy,
  } = req.body;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    // Step 1: Find the existing leave request
    const currentLeave = await db.applyleave.findOne({ where: { id } });

    if (!currentLeave) {
      await db.logs.create({
        user_id: logid || 0,
        api: `Edit Leave/${id}`,
        message: "Failed",
        data: JSON.stringify({ reason: "Leave request not found" }),
        ip: logip || "unknown",
        date: dateString,
        time: timeString,
      });

      return res.status(404).json({
        success: false,
        message: "Leave request not found.",
      });
    }

    // Step 2: Save current leave info for logs
    const {
      user_id,
      type: oldType,
      policytype: oldPolicyType,
      start_date: oldStart,
      end_date: oldEnd,
      status: oldStatus,
    } = currentLeave;

    // Step 3: Update the leave request
    const [updated] = await db.applyleave.update(
      {
        start_date,
        end_date,
        shortOutTime,
        shortInTime,
        status,
        type,
        comment: reason,
        policytype: leaveTypepolicy,
      },
      { where: { id } }
    );

    if (!updated) {
      await db.logs.create({
        user_id: logid || user_id || 0,
        api: `Edit Leave/${id}`,
        message: "Failed",
        data: JSON.stringify({
          reason: "Leave request found but not updated.",
          attempted_update: {
            start_date,
            end_date,
            shortOutTime,
            shortInTime,
            status,
            type,
            reason,
            policytype: leaveTypepolicy,
          },
        }),
        ip: logip || "unknown",
        date: dateString,
        time: timeString,
      });

      return res.status(400).json({
        success: false,
        message: "Leave request found but not updated.",
      });
    }

    // Step 4: Log the successful update
    await db.logs.create({
      user_id: logid || user_id || 0,
      api: `Edit Leave/${id}`,
      message: "Success",
      data: JSON.stringify({
        old_leave: {
          start_date: oldStart,
          end_date: oldEnd,
          shortOutTime: currentLeave.shortOutTime,
          shortInTime: currentLeave.shortInTime,
          type: oldType,
          policytype: oldPolicyType,
          status: oldStatus,
        },
        new_leave: {
          start_date,
          end_date,
          shortOutTime,
          shortInTime,
          type,
          policytype: leaveTypepolicy,
          status,
          reason,
        },
      }),
      ip: logip || "unknown",
      date: dateString,
      time: timeString,
    });

    // Step 5: Respond to client
    return res.status(200).json({
      success: true,
      message: "Leave request updated successfully.",
    });
  } catch (error) {
    console.error("❌ Error updating leave request:", error);

    await db.logs.create({
      user_id: logid || 0,
      api: `Edit Leave/${id}`,
      message: "Failed",
      data: JSON.stringify({ error: error.message, stack: error.stack }),
      ip: logip || "unknown",
      date: dateString,
      time: timeString,
    });

    return res.status(500).json({
      success: false,
      message: "Internal server error while updating leave request.",
      error: error.message,
    });
  }
};

const LoginAsClient = async (req, res) => {
  const { id } = req.params;
  const { admintoken } = req.query;

  try {
    // ✅ 1. Find the user with their role
    const user = await db.users.findOne({
      where: { id },
      include: [
        {
          model: db.roles,
          as: "roleDetails",
          attributes: ["id", "role"],
        },
      ],
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // ✅ 2. If user is Admin, check admin token
    if (user.roleDetails.role === "Admin") {
      if (!admintoken) {
        return res.status(401).json({
          message: "Unauthorized - Admin token is required",
        });
      }

      if (user.token != admintoken) {
        return res.status(401).json({
          message: "Unauthorized - Invalid Admin token",
        });
      }
    }

    let isValidToken = false;

    if (user.token) {
      try {
        isValidToken = verifyusertoken(user.token);
      } catch (err) {
        console.error("Token verification failed:", err.message);
        isValidToken = false;
      }
    }

    // ✅ 3. If token missing or invalid, generate a new one
    if (!user.token || !isValidToken) {
      const newToken = generateToken(user.id, user.roleDetails.role);

      await db.users.update({ token: newToken }, { where: { id } });

      return res.status(200).json({
        user: { ...user.toJSON(), token: newToken },
        message: !user.token
          ? "New token generated because it was missing."
          : "New token generated because previous was invalid or expired.",
      });
    }

    // ✅ 4. If valid token, return success
    return res.status(200).json({
      user: { ...user.toJSON(), token: user.token },
      message: "Successfully retrieved data",
    });
  } catch (error) {
    console.error("Error retrieving user:", error);
    return res.status(500).json({
      message: "An error occurred while retrieving user data",
      error: error.message,
    });
  }
};

const fetchCountry = async (req, res) => {
  try {
    const countries = await db.countries.findAll();
    res.json(countries);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const fetchState = async (req, res) => {
  try {
    const countryId = req.params.id;
    const states = await db.states.findAll({
      where: { country_id: countryId },
    });
    res.json(states);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const fetchCity = async (req, res) => {
  try {
    const stateId = req.params.id;
    const cities = await db.cities.findAll({ where: { state_id: stateId } });
    res.json(cities);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const getallEmpid = async (req, res) => {
  try {
    const users = await db.users.findAll({
      attributes: ["empid"],
    });

    if (users.length === 0) {
      return res.status(404).json({ message: "No employees found" });
    }

    const empIds = users.map((user) => user.empid);

    return res.status(200).json(empIds);
  } catch (error) {
    console.error("Error fetching employee IDs:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const FetchCountryCode = async (req, res) => {
  try {
    const result = await db.countries.findAll({
      attributes: ["phoneCode"],
    });

    return res.status(200).json(result);
  } catch (error) {
    return res.status(500).json({ message: error });
  }
};

const FetchCountryCodeById = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await db.countries.findAll({
      where: { id },
      attributes: ["phoneCode"],
    });

    return res.json(result);
  } catch (error) {
    console.error("Error fetching country code:", error);
    return res.status(500).json({ error: "Failed to fetch country code" });
  }
};

const upComingBirthday = async (req, res) => {
  try {
    const today = moment().tz("Asia/Kolkata");
    const currentMonth = today.month() + 1;
    const currentDay = today.date();

    const users = await db.users.findAll({
      attributes: [
        "first_name",
        "last_name",
        "middle_name",
        "emp_id",
        "date_of_birth",
      ],
      include: [
        {
          model: db.designations,
          as: "designationDetails",
          attributes: ["designation_name"],
        },
      ],

      where: {
        [Op.and]: [
          Sequelize.where(
            Sequelize.fn("MONTH", Sequelize.col("date_of_birth")),
            currentMonth
          ),
          Sequelize.where(Sequelize.fn("DAY", Sequelize.col("date_of_birth")), {
            [Op.gte]: currentDay,
          }),
        ],
      },
      order: [[Sequelize.fn("DAY", Sequelize.col("date_of_birth")), "ASC"]],
    });

    return res.json(users);
  } catch (error) {
    console.error("Error fetching upcoming birthdays:", error);
    return res.status(500).json({ error: "Internal server error" });
  }
};

const LeaveUserDashboard = async (req, res) => {
  try {
    const startOfMonth = moment().startOf("month").format("YYYY-MM-DD");
    const endOfMonth = moment().endOf("month").format("YYYY-MM-DD");

    const leaveData = await db.applyleave.findAll({
      where: {
        [Op.or]: [
          {
            status: "Approved",
            [Op.or]: [
              {
                start_date: { [Op.lte]: endOfMonth },
                end_date: { [Op.gte]: startOfMonth },
              },
              {
                start_date: {
                  [Op.between]: [startOfMonth, endOfMonth],
                },
                end_date: {
                  [Op.is]: null,
                },
              },
            ],
          },
          {
            [Op.or]: [
              {
                shortOutTime: { [Op.not]: null },
              },
              {
                shortInTime: { [Op.not]: null },
              },
            ],
            createdAt: {
              [Op.between]: [new Date(startOfMonth), new Date(endOfMonth)],
            },
          },
        ],
      },
      include: [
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
            "designation_id",
          ],
          include: [
            {
              model: db.designations,
              as: "designationDetails",
              attributes: ["designation_name"],
            },
          ],
        },
      ],
    });

    return res.json(leaveData);
  } catch (error) {
    console.error("LeaveUserDashboard error:", error);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};

const fetchIdtoEmployeeId = async (req, res) => {
  const { id } = req.params;

  try {
    const user = await db.users.findOne({
      where: { id },
      attributes: ["emp_id"],
    });

    if (!user) {
      return res.status(404).json({ message: "Employee not found" });
    }

    return res.status(200).json({ emp_id: user.emp_id });
  } catch (error) {
    console.error("Error fetching employee ID:", error);
    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};

const CountRemoteWork = async (req, res) => {
  try {
    const users = await db.users.findAll({
      where: {
        office_type: "remoteWork",
        role: {
          [Op.ne]: 1 || "1",
        },
        status: {
          [Op.ne]: "0" || 0,
        },
      },
      attributes: ["id"], // Only select user ID
    });

    const userIds = users.map((user) => user.id);
    const userCount = userIds.length;

    res.status(200).json({ count: userCount, ids: userIds });
  } catch (error) {
    console.error("Error counting remote work users:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

const deleteUserImageWhileEditing = async (req, res) => {
  const { id } = req.params;

  try {
    const user = await db.users.findOne({ where: { id } });

    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // Delete image file from server
    if (user.image) {
      const imagePath = path.join(__dirname, "../uploads/", user.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
        console.log("Image deleted:", imagePath);
      }
    }

    // Set image to null and save
    user.image = null;
    await user.save();

    return res
      .status(200)
      .json({ success: true, message: "Image deleted successfully." });
  } catch (error) {
    console.error("Error deleting user image:", error);
    return res
      .status(500)
      .json({ success: false, message: "Internal server error" });
  }
};
const Logout = async (req, res) => {
  const logoutUserId = req.params.id; // The employee being logged out
  const { logid, logip } = req.body;

  const currentDate = new Date();
  const dateString = currentDate.toISOString().split("T")[0];
  const timeString = currentDate.toTimeString().split(" ")[0];

  try {
    // 1️⃣ Fetch logging user details
    const logUser = await db.users.findOne({
      where: { id: logid },
      attributes: [
        "id",
        "first_name",
        "middle_name",
        "last_name",
        "email",
        "role",
      ],
    });

    if (!logUser) {
      return res.status(404).json({
        success: false,
        message: "Logging user not found.",
      });
    }

    // 2️⃣ Update the target user's current_out_time in `users` table
    const targetUser = await db.users.findOne({
      where: { id: logoutUserId },
    });

    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User to log out not found.",
      });
    }

    await db.users.update(
      { current_out_time: timeString }, // 🕑 Your `users` table must have this column!
      { where: { id: logoutUserId } }
    );

    // 3️⃣ Log the action in `logs` table
    await db.logs.create({
      user_id: logid,
      api: "/Logout Employee Panel",
      message: "Employee logged out successfully",
      data: JSON.stringify({
        logoutUserId,
        logUser: {
          id: logUser.id,
          name: `${logUser.first_name} ${logUser.middle_name || ""} ${
            logUser.last_name || ""
          }`.trim(),
          email: logUser.email,
          role: logUser.role,
        },
        current_out_time: timeString,
      }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(200).json({
      success: true,
      message: "Employee logged out successfully.",
    });
  } catch (error) {
    console.error("Error during logout:", error);

    await db.logs.create({
      user_id: logid,
      api: "/Logout Employee Panel",
      message: "Failed",
      data: JSON.stringify({
        logoutUserId,
        error: error.message,
      }),
      ip: logip,
      date: dateString,
      time: timeString,
    });

    return res.status(500).json({
      success: false,
      message: "An error occurred while logging out.",
      error: error.message,
    });
  }
};

const CheckAuthenticateUser = async (req, res) => {
  const { id, role } = req.query;
  try {
    const user = await db.users.findOne({
      where: { id },
      include: [
        {
          model: db.roles,
          as: "roleDetails",
          attributes: ["id", "role"],
        },
      ],
    });

    if (!user) {
      return res.status(401).json({ message: "Unauthorized: user not found" });
    }

    if (!user.roleDetails) {
      return res
        .status(401)
        .json({ message: "Unauthorized: user role missing" });
    }

    if (user.roleDetails.role !== role) {
      return res.status(401).json({ message: "Unauthorized: role mismatch" });
    }

    // ✅ Matches
    return res.status(200).json({
      message: "Authorized",
      user: {
        id: user.id,
        name: user.name,
        role: user.roleDetails.role,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Server error" });
  }
};

// setting table Logs
const AddLogsFieldinSettingLog = async (req, res) => {
  const { value } = req.body;

  try {
    // 🔍 Check if it already exists
    const existingSetting = await db.settingtable.findOne({
      where: {
        setting_name: "logs Delete",
        dependent_table: "logs",
      },
    });

    if (existingSetting) {
      // ✅ Update value if found
      existingSetting.value = value || "0";
      await existingSetting.save();

      return res.status(200).json({
        success: true,
        data: existingSetting,
        message: "Setting updated successfully!",
      });
    } else {
      // ✅ Create new if not found
      const result = await db.settingtable.create({
        setting_name: "logs Delete",
        dependent_table: "logs",
        value: value || "0",
      });

      return res.status(201).json({
        success: true,
        data: result,
        message: "Setting added successfully!",
      });
    }
  } catch (error) {
    console.error("Error creating/updating setting:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
};

const fetchvalueoflog = async (req, res) => {
  try {
    let logs = await db.settingtable.findOne({
      where: { setting_name: "logs Delete" },
    });

    if (!logs) {
      logs = await db.settingtable.create({
        setting_name: "logs Delete",
        dependent_table: "logs",
        value: 0,
      });
    }

    return res.json(logs);
  } catch (error) {
    console.error("Error fetching log setting:", error);
    return res
      .status(500)
      .json({ message: "Server error", error: error.message });
  }
};

const CountLeavePolicy = async (req, res) => {
  try {
    const userId = req.params.id;
    const today = moment();
    const currentYear = today.year();

    // Define session range (Jan–Jun or Jul–Dec)
    const isFirstSession = today.month() < 6;
    const sessionStart = isFirstSession
      ? `${currentYear}-01-01`
      : `${currentYear}-07-01`;
    const sessionEnd = isFirstSession
      ? `${currentYear}-06-30`
      : `${currentYear}-12-31`;

    // Fetch attendance records for the session
    const attendanceRecords = await db.attendances.findAll({
      where: {
        user_id: userId,
        date: {
          [Op.between]: [sessionStart, sessionEnd],
        },
        status: {
          [Op.in]: ["Leave", "Halfday", "ShortLeave"],
        },
      },
    });

    // Leave counters
    let casual = 0;
    let planned = 0;
    let medical = 0;

    for (const record of attendanceRecords) {
      const type = record.status?.toLowerCase(); // e.g., fullday, halfday
      const policy = record.leavetype?.toLowerCase(); // e.g., casualleave

      let valueToAdd = 0;

      if (type === "leave") {
        valueToAdd = 1;
      } else if (type === "halfday") {
        valueToAdd = 0.5;
      } else if (type === "shortleave") {
        valueToAdd = 0.25;
      } else {
        continue;
      }

      // Add to corresponding counter
      if (policy === "casualleave") casual += valueToAdd;
      else if (policy === "plannedleave") planned += valueToAdd;
      else if (policy === "medicalleave") medical += valueToAdd;
    }

    res.json({
      user_id: userId,
      session: `${sessionStart} to ${sessionEnd}`,
      casual_leave: casual,
      planned_leave: planned,
      medical_leave: medical,
    });
  } catch (err) {
    console.error("Error in CountLeavePolicy:", err);
    res.status(500).json({ error: "Internal server error" });
  }
};
//
const ReportAttendance = async (req, res) => {
  const { start_date, end_date } = req.query;

  try {
    // Fetch all users EXCEPT those with role = 1
    const users = await db.users.findAll({
      where: {
        role: { [Op.ne]: 1 }, // NOT EQUAL TO 1
      },
    });

    const attendanceRecords = await db.attendances.findAll({
      where: {
        date: {
          [Op.between]: [start_date, end_date],
        },
      },
    });

    // Map: attendanceMap[user_id][date] = status
    const attendanceMap = {};
    attendanceRecords.forEach((record) => {
      const dateKey = new Date(record.date).toISOString().split("T")[0];
      if (!attendanceMap[record.user_id]) attendanceMap[record.user_id] = {};
      attendanceMap[record.user_id][dateKey] = record.status;
    });

    // Create list of working dates (Mon–Fri only)
    const workingDates = [];
    const current = new Date(start_date);
    const end = new Date(end_date);

    while (current <= end) {
      const day = current.getDay();
      if (day !== 0 && day !== 6) {
        workingDates.push(current.toISOString().split("T")[0]);
      }
      current.setDate(current.getDate() + 1);
    }

    // CSV Header
    let csv = "User Name,Total Days,Present,Absent,Leave\n";

    for (const user of users) {
      let present = 0,
        leave = 0,
        absent = 0;

      for (const date of workingDates) {
        const status = (
          attendanceMap[user.id]?.[date] || "Absent"
        ).toLowerCase();

        if (status === "present") {
          present += 1;
        } else if (status === "leave") {
          leave += 1;
        } else if (status === "halfday") {
          leave += 0.5;
          absent += 0.5;
        } else if (status === "shortleave") {
          leave += 0.25;
          absent += 0.75;
        } else {
          absent += 1;
        }
      }

      const totalDays = workingDates.length;
      const fullName = `${user.first_name} ${user.middle_name || ""} ${
        user.last_name || ""
      }`.trim();

      csv += `"${fullName}",${totalDays},${present},${absent},${leave}\n`;
    }

    // Send CSV
    res.setHeader("Content-Type", "text/csv");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=attendance_summary.csv"
    );
    res.status(200).send(csv);
  } catch (error) {
    console.error("Error generating CSV report:", error);
    res.status(500).json({ error: "Failed to generate report." });
  }
};

// LeaveUserDashboard();
module.exports = {
  getallEmpid,
  fetchCountry,
  fetchCity,
  fetchState,
  uploadImage,
  getImage,
  addUser,
  getAllUsers,
  getUser,
  updateUser,
  deleteUser,
  upload,
  getAttendance,
  saveComment,
  deleteAttendance,
  saveRecord,
  viewUser,
  viewUserAttendance,
  logs,
  deletelog,
  adddepartment,
  getdepartmentdetail,
  editdepartment,
  deletedepartment,
  adddesignation,
  getdesignation,
  editdesignation,
  deletedesignation,
  getadmindepartment,
  getadmindesignation,
  allattendancedownload,
  admincountLeaveNotifications,
  adminshowleaveDatanotification,
  adminshowAllLeaveuser,
  employeelistdownload,
  countTodayAttendance,
  countApprovedLeaves,
  AddattandanceAdmin,
  searchUser,
  geteditleave,
  editleave,
  editProfileofuser,
  updateuser,
  LoginAsClient,
  FetchCountryCode,
  FetchCountryCodeById,
  upComingBirthday,
  LeaveUserDashboard,
  fetchIdtoEmployeeId,
  CountRemoteWork,
  hradminshowleaveDatanotification,
  hradmincountLeaveNotifications,
  deleteUserImageWhileEditing,
  Logout,
  CheckAuthenticateUser,
  AddLogsFieldinSettingLog,
  fetchvalueoflog,
  CountLeavePolicy,
  ReportAttendance,
};
